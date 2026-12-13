// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import {
  FreshSignInRequired,
  NotFound,
  PermissionDenied,
  WebhookLimitReached,
  WebhookUrlRefused,
} from "../errors.js";
import { Id } from "../ids.js";
import { WebhookSecret } from "../webhooks.js";
import { access } from "./access-rule.js";
import { Label, Timestamp } from "./common.js";
export const WebhookUrl = Schema.String.check(
  Schema.isMaxLength(2048),
  Schema.isPattern(/^https:\/\/[^\s/?#]+[^\s]*$/),
);
const webhookFields = {
  id: Id,
  url: WebhookUrl,
  name: Schema.NullOr(Label),
  progress_events: Schema.Boolean,
  failing_since: Schema.NullOr(Timestamp),
  disabled_at: Schema.NullOr(Timestamp),
  created_at: Timestamp,
};
export const Webhook = Schema.Struct(webhookFields).annotate({
  identifier: "Webhook",
});
export const WebhookSigningSecret = Schema.Struct({
  signing_secret: WebhookSecret,
}).annotate({
  identifier: "WebhookSigningSecret",
});
export const NewWebhook = Schema.Struct({
  ...webhookFields,
  ...WebhookSigningSecret.fields,
}).annotate({ identifier: "NewWebhook" });
export const WebhookInput = Schema.Struct({
  url: WebhookUrl,
  name: Schema.optionalKey(Schema.NullOr(Label)),
  progress_events: Schema.optionalKey(Schema.Boolean),
}).annotate({ identifier: "WebhookInput" });
export const WebhookUpdate = Schema.Struct({
  url: Schema.optionalKey(WebhookUrl),
  name: Schema.optionalKey(Schema.NullOr(Label)),
  progress_events: Schema.optionalKey(Schema.Boolean),
  enabled: Schema.optionalKey(Schema.Boolean),
}).annotate({ identifier: "WebhookUpdate" });
const webhookParams = { webhook_id: Id };
const managers = access({
  key_scopes: ["webhooks:write"],
  permission: "webhooks:manage",
  fresh_sign_in: true,
});
export const WebhooksGroup = HttpApiGroup.make("webhooks")
  .add(
    HttpApiEndpoint.get("list", "/webhooks", {
      success: Schema.Array(Webhook),
      error: [PermissionDenied],
    }).annotateMerge(
      access({ key_scopes: ["webhooks:write"], permission: "webhooks:manage" }),
    ),
  )
  .add(
    HttpApiEndpoint.post("create", "/webhooks", {
      payload: WebhookInput,
      success: NewWebhook,
      error: [
        PermissionDenied,
        FreshSignInRequired,
        WebhookUrlRefused,
        WebhookLimitReached,
      ],
    }).annotateMerge(managers),
  )
  .add(
    HttpApiEndpoint.patch("update", "/webhooks/:webhook_id", {
      params: webhookParams,
      payload: WebhookUpdate,
      success: Webhook,
      error: [
        PermissionDenied,
        FreshSignInRequired,
        NotFound,
        WebhookUrlRefused,
      ],
    }).annotateMerge(managers),
  )
  .add(
    HttpApiEndpoint.delete("delete", "/webhooks/:webhook_id", {
      params: webhookParams,
      error: [PermissionDenied, FreshSignInRequired, NotFound],
    }).annotateMerge(managers),
  )
  .add(
    HttpApiEndpoint.post(
      "rotate_secret",
      "/webhooks/:webhook_id/rotate_secret",
      {
        params: webhookParams,
        success: WebhookSigningSecret,
        error: [PermissionDenied, FreshSignInRequired, NotFound],
      },
    ).annotateMerge(managers),
  );
