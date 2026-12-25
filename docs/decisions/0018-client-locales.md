# 0018: Browser-local language preferences

Status: accepted

## Context

The player UI already has an English dictionary. Guests need a way to read the join screen before signing in.

## Decision

Ship English and Simplified Chinese together. A supported `lang` query parameter takes priority over the browser's stored setting, with English as the default. Remove the parameter after applying it and keep invite parameters intact. Update the document language and render labels again when the preference changes.

## Consequences

No database, protocol or installation changes are required. The client bundle includes the second dictionary. Both dictionaries need updates when UI strings change. Unit tests compare keys and placeholders. Player names, messages, authored map content and unrecognized diagnostics remain unchanged.
