"""Send real requests through a local CONNECT proxy. Nothing leaves this machine."""

import base64
import json
import ssl
import subprocess
import tempfile
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from os import environ
from pathlib import Path
from socket import create_connection
from socketserver import StreamRequestHandler, ThreadingTCPServer
from threading import Thread
from types import ModuleType
from unittest.mock import MagicMock, patch

from felix_sdk import Client, download
from felix_sdk._http import find_proxy, upload_source


class Service(BaseHTTPRequestHandler):
    """Stand in for both Felix and storage, and keep what each request carried."""

    def reply(self, status, body=b""):
        """Record a request once its body has arrived."""
        size = int(self.headers.get("Content-Length", 0))
        self.server.seen.append((self.path, dict(self.headers), self.rfile.read(size)))
        self.send_response(status)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        """Answer an API read or a download."""
        self.reply(200, b'{"projects":[]}')

    def do_POST(self):
        """Accept an upload."""
        self.reply(204)

    def log_message(self, *args):
        """Keep the test output quiet."""


class Proxy(StreamRequestHandler):
    """Open a tunnel to the host asked for, and keep every byte the client sent."""

    def handle(self):
        """Refuse a wrong password, as a company proxy does."""
        head = b""
        while not head.endswith(b"\r\n\r\n"):
            head += self.rfile.readline()
        self.server.seen.append(head)
        if self.server.login and self.server.login not in head:
            self.wfile.write(b"HTTP/1.1 407 Proxy Authentication Required\r\n\r\n")
            return
        host, port = head.split()[1].decode().rsplit(":", 1)
        with create_connection((host, int(port)), 5) as target:
            self.wfile.write(b"HTTP/1.1 200 Connection established\r\n\r\n")
            back = Thread(target=self.copy, args=(target, self.connection))
            back.start()
            self.copy(self.connection, target, self.server.seen)
            back.join()

    @staticmethod
    def copy(source, dest, seen=None):
        """Relay one direction until that side closes."""
        try:
            while data := source.recv(65536):
                if seen is not None:
                    seen.append(data)
                dest.sendall(data)
        except OSError:
            return


class TestProxy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        """Make a certificate for localhost that only SSL_CERT_FILE makes trusted."""
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.cert, key = Path(tmp.name) / "cert.pem", Path(tmp.name) / "key.pem"
        subprocess.run(
            ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1"]
            + ["-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost"]
            + ["-addext", "keyUsage=critical,digitalSignature,keyCertSign"]
            + ["-keyout", str(key), "-out", str(cls.cert)],
            check=True,
            capture_output=True,
        )
        cls.tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        cls.tls.load_cert_chain(cls.cert, key)

    def setUp(self):
        """Start a service and a proxy that asks for a password."""
        self.service = self.start(ThreadingHTTPServer, Service)
        self.service.socket = self.tls.wrap_socket(
            self.service.socket, server_side=True, do_handshake_on_connect=False
        )
        self.proxy = self.start(ThreadingTCPServer, Proxy)
        self.proxy.login = base64.b64encode(b"user:p@ss/word")
        self.host = f"localhost:{self.service.server_port}"
        self.client = Client(base_url="https://" + self.host, token="bearer-secret")
        self.configure(f"http://user:p%40ss%2Fword@127.0.0.1:{self.port(self.proxy)}")

    def start(self, server_type, handler):
        """Serve on a free local port until the test ends."""
        server = server_type(("127.0.0.1", 0), handler)
        server.daemon_threads = True
        server.seen = []
        server.handle_error = lambda *args: None  # Some clients refuse on purpose
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        Thread(target=server.serve_forever, args=(0.01,), daemon=True).start()
        return server

    @staticmethod
    def port(server):
        """Read the port the system chose."""
        return server.server_address[1]

    def configure(self, address, **settings):
        """Replace the environment, as an IT team would set it."""
        names = {"HTTPS_PROXY": address, "SSL_CERT_FILE": str(self.cert), **settings}
        env = patch.dict(environ, names, clear=True)
        env.start()
        self.addCleanup(env.stop)

    def test_request(self):
        """Felix gets the bearer through the tunnel. The proxy gets only its own login."""
        self.assertEqual(self.client.api_keys.access(), {"projects": []})
        self.assertEqual(
            self.service.seen[0][1]["Authorization"], "Bearer bearer-secret"
        )
        self.assertNotIn("Proxy-Authorization", self.service.seen[0][1])
        connect, *relayed = self.proxy.seen
        self.assertTrue(connect.startswith(f"CONNECT {self.host} ".encode()))
        self.assertIn(
            b"Proxy-Authorization: Basic " + self.proxy.login + b"\r\n", connect
        )
        self.assertTrue(relayed)
        sent = connect + b"".join(relayed)
        self.assertNotIn(b"bearer-secret", sent)
        self.assertNotIn(b"/v1/access", sent)

    def test_upload_and_download(self):
        """Both storage transfers use the proxy too, without the bearer."""
        form = {
            "url": f"https://{self.host}/up",
            "max_bytes": 99,
            "fields": {"key": "k"},
        }
        upload_source(form, BytesIO(b"document text"))
        self.assertEqual(len(self.connects()), 1)
        link = {"file": "vectors", "run": 1, "url": f"https://{self.host}/file?sig=s"}
        self.assertEqual(json.loads(b"".join(download(link, 1))), {"projects": []})
        self.assertEqual(len(self.connects()), 2)
        up, down = self.service.seen
        self.assertIn(b"document text", up[2])
        self.assertEqual(down[0], "/file?sig=s")
        self.assertNotIn("Authorization", {**up[1], **down[1]})
        self.assertNotIn(b"document text", b"".join(self.proxy.seen))

    def connects(self):
        """List the tunnels the proxy was asked for."""
        return [data for data in self.proxy.seen if data.startswith(b"CONNECT ")]

    def test_no_proxy(self):
        """A host in NO_PROXY is reached directly."""
        self.configure(environ["HTTPS_PROXY"], NO_PROXY="localhost")
        self.client.api_keys.access()
        self.assertEqual(len(self.service.seen), 1)
        self.assertEqual(self.proxy.seen, [])

    def test_certificate_is_checked_for_the_service(self):
        """The certificate must be trusted and name the service. The proxy's name is no help."""
        self.configure(environ["HTTPS_PROXY"], SSL_CERT_FILE="/nonexistent")
        with self.assertRaises(ssl.SSLCertVerificationError):
            self.client.api_keys.access()
        self.configure(environ["HTTPS_PROXY"], SSL_CERT_FILE=str(self.cert))
        other = f"https://127.0.0.1:{self.port(self.service)}"
        with self.assertRaisesRegex(ssl.SSLCertVerificationError, "127.0.0.1"):
            Client(base_url=other, token="bearer-secret").api_keys.access()
        self.assertEqual(self.service.seen, [])

    def test_errors_hide_secrets(self):
        """Neither a refusal nor a bad setting repeats the proxy's password or the bearer."""
        port = self.port(self.proxy)
        for address, kind in (
            (f"http://user:hunter2@127.0.0.1:{port}", OSError),
            (f"https://user:hunter2@127.0.0.1:{port}", ValueError),
            (f"socks5://user:hunter2@127.0.0.1:{port}", ValueError),
            (f"http://user:hunter2/x@127.0.0.1:{port}", ValueError),
            (f"http://user:hunter2[@127.0.0.1:{port}", ValueError),
        ):
            with self.subTest(address), self.assertRaises(kind) as error:
                self.configure(address)
                self.client.api_keys.access()
            exc = error.exception
            while exc:
                self.assertNotIn("hunter2", str(exc))
                self.assertNotIn("bearer-secret", str(exc))
                exc = exc.__cause__ or exc.__context__
        self.assertEqual(self.service.seen, [])

    def test_settings(self):
        """Accept the forms urllib accepts, and connect directly without a setting."""
        self.configure("proxy.example.org:8080")
        self.assertEqual(
            find_proxy("a.example").geturl(), "http://proxy.example.org:8080"
        )
        with patch("felix_sdk._http.getproxies", return_value={}):
            self.assertIsNone(find_proxy("a.example"))

    def test_watch(self):
        """The optional WebSocket client is given the same proxy, or none at all."""
        sync, errors = ModuleType("client"), ModuleType("exceptions")
        errors.WebSocketException = type("WebSocketException", (Exception,), {})
        modules = {
            "websockets": ModuleType("websockets"),
            "websockets.sync": ModuleType("sync"),
            "websockets.sync.client": sync,
            "websockets.exceptions": errors,
        }
        realtime = Client(
            base_url="https://api.example.org",
            token="t",
            realtime_url="wss://ws.example.org",
        )
        job = {"run": 1, "status": "completed", "parts_done": 1, "part_count": 1}
        for settings, expected in (
            ({}, environ["HTTPS_PROXY"]),
            ({"NO_PROXY": "ws.example.org"}, None),
        ):
            self.configure(environ["HTTPS_PROXY"], **settings)
            sync.connect = MagicMock()
            socket = sync.connect.return_value.__enter__.return_value
            socket.recv.return_value = (
                '{"channel":"jobs","type":"subscribed","job_id":"j"}'
            )
            with (
                patch.dict("sys.modules", modules),
                patch.object(realtime.jobs, "_ticket", return_value={"ticket": "t"}),
                patch.object(realtime.jobs, "get", return_value=job),
            ):
                self.assertEqual(list(realtime.jobs.watch("j")), [job])
            self.assertEqual(sync.connect.call_args.kwargs["proxy"], expected)


if __name__ == "__main__":
    unittest.main()
