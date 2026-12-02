// Copyright (c) 2026 Spinabot Inc. All rights reserved. Use is governed by the Agent Park Plugin Licence in LICENSE.
// Agent Park for Claude Code: the secret rules lib/redact.js runs (patterns only: no secret, no example of one).
export const SECRET_RULES_TABLE = {
    "version": 1,
    "names": {
        "always": [
            "secret",
            "secrets",
            "password",
            "passwords",
            "passwd",
            "passphrase",
            "credential",
            "credentials",
            "apikey",
            "secretkey",
            "privatekey",
            "accesskey",
            "authtoken",
            "accesstoken",
            "refreshtoken",
            "sessiontoken",
            "clientsecret",
            "sessionid",
            "sessid",
            "phpsessid",
            "csrftoken",
            "xsrftoken"
        ],
        "endings": [
            "password",
            "passwords",
            "passwd",
            "secret",
            "secrets",
            "passphrase",
            "credential",
            "credentials"
        ],
        "lastOnly": [
            "pass",
            "token",
            "tokens",
            "key",
            "keys",
            "pwd"
        ],
        "needsWordBefore": [
            "key",
            "keys",
            "pwd"
        ],
        "notSecretQualifiers": [
            "primary",
            "foreign",
            "sort",
            "partition",
            "unique",
            "composite",
            "cache",
            "idempotency",
            "public",
            "lookup",
            "map",
            "dict",
            "object",
            "row",
            "column",
            "table",
            "index",
            "hot",
            "short",
            "translation",
            "i18n",
            "react",
            "list",
            "item",
            "group",
            "cursor",
            "sequence",
            "registry",
            "max",
            "min",
            "input",
            "output",
            "total",
            "prompt",
            "completion",
            "page",
            "next",
            "continuation",
            "cancellation",
            "cancel",
            "eos",
            "bos",
            "pad",
            "sep",
            "unk",
            "special",
            "keyboard",
            "ssh",
            "gpg",
            "host",
            "known"
        ],
        "notSecretLast": [
            "path",
            "file",
            "dir",
            "url",
            "uri",
            "endpoint",
            "name",
            "id",
            "length",
            "len",
            "min",
            "max",
            "count",
            "size",
            "type",
            "mode",
            "policy",
            "hint",
            "label",
            "field",
            "env",
            "var",
            "header",
            "prefix",
            "suffix",
            "regex",
            "pattern",
            "enabled",
            "required",
            "expiry",
            "expires",
            "ttl",
            "timeout",
            "version",
            "rule",
            "rules",
            "reset",
            "changed",
            "strength",
            "manager",
            "store",
            "location",
            "format",
            "layout",
            "algorithm"
        ]
    },
    "placeholders": [
        "^\\$\\{[^}]*\\}$",
        "^\\$[A-Za-z_][A-Za-z0-9_]*$",
        "^%[A-Za-z_][A-Za-z0-9_]*%$",
        "^<[^<>]*>$",
        "^\\{\\{[^{}]*\\}\\}$",
        "^your[-_ ]",
        "^(?:changeme|change[-_]me|placeholder|example|redacted|none|null|undefined|true|false|dummy|sample|password|secret)$",
        "^\\*+$",
        "^x{3,}$",
        "^\\.{3,}$",
        "^…$",
        "^\\[redacted(?::[a-z-]+)?\\]$",
        "^(?:process\\.env|os\\.environ|env|secrets)[.\\[(]",
        "^[A-Za-z_$][\\w$]*\\($",
        "^[A-Za-z_$][\\w$]*(?:\\.[A-Za-z_$][\\w$]*)+\\(?$"
    ],
    "rules": [
        {
            "id": "private-key",
            "kind": "private-key",
            "pattern": "-----BEGIN ((?:[A-Z0-9]+ )*)PRIVATE KEY( BLOCK)?-----[\\s\\S]*?(?:-----END \\1PRIVATE KEY\\2-----|$)",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "db-password",
            "kind": "db-password",
            "pattern": "\\b((?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\\+srv)?|rediss?|amqps?|mssql|sqlserver|cockroachdb|clickhouse)://[^\\s:/?#@]+:)([^\\s/?#@]+)(?=@)",
            "flags": "g",
            "secret": 2,
            "placeholders": true
        },
        {
            "id": "url-password",
            "kind": "url-password",
            "pattern": "\\b([a-z][a-z0-9+.-]{1,20}://[^\\s:/?#@]+:)([^\\s/?#@]+)(?=@)",
            "flags": "gi",
            "secret": 2,
            "placeholders": true
        },
        {
            "id": "jwt",
            "kind": "jwt",
            "pattern": "\\beyJ[A-Za-z0-9_-]{8,}\\.eyJ[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "code-host-token",
            "kind": "api-key",
            "pattern": "\\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{36,}|glpat-[A-Za-z0-9_-]{20,})",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "npm-token",
            "kind": "api-key",
            "pattern": "\\bnpm_[A-Za-z0-9]{36}\\b",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "chat-app-token",
            "kind": "api-key",
            "pattern": "\\b(?:xox[a-z]-[A-Za-z0-9-]{10,}|xapp-\\d-[A-Za-z0-9-]{10,})",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "chat-webhook",
            "kind": "api-key",
            "pattern": "\\bhttps://hooks\\.slack\\.com/(?:services|workflows|triggers)/[A-Za-z0-9_/-]{20,}",
            "flags": "gi",
            "secret": 0
        },
        {
            "id": "cloud-api-key",
            "kind": "api-key",
            "pattern": "\\bAIza[0-9A-Za-z_-]{35}\\b",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "oauth-access-token",
            "kind": "api-key",
            "pattern": "\\bya29\\.[A-Za-z0-9_-]{20,}",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "aws-access-key-id",
            "kind": "aws-key",
            "pattern": "\\b(?:AKIA|ASIA)[0-9A-Z]{16}\\b",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "sk-key",
            "kind": "api-key",
            "pattern": "\\bsk-(?=[A-Za-z0-9_-]*\\d)[A-Za-z0-9_-]{20,}",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "stripe-key",
            "kind": "api-key",
            "pattern": "\\b[rs]k_(?:live|test)_(?=[A-Za-z0-9]*\\d)[A-Za-z0-9]{16,}",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "agentpark-token",
            "kind": "api-key",
            "pattern": "\\bap[or]_(?=[A-Za-z0-9_-]{0,42}[A-Z])(?=[A-Za-z0-9_-]{0,42}[a-z])[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])",
            "flags": "g",
            "secret": 0
        },
        {
            "id": "cookie-header",
            "kind": "secret",
            "pattern": "(?<![A-Za-z0-9-])((?:[Ss][Ee][Tt]-)?[Cc][Oo][Oo][Kk][Ii][Ee][ \\t]*:[ \\t]*)(?=[^\\r\\n]{0,512}?(?<![^\\s;:])(?:[!#$%&'*+.^_`|~0-9A-Za-z-]{0,64}(?:[Ss][Ee][Ss][Ss]|[Ss][Ii][Dd]|[Aa][Uu][Tt][Hh]|[Tt][Oo][Kk][Ee][Nn]|[Cc][Ss][Rr][Ff]|[Xx][Ss][Rr][Ff]|[Jj][Ww][Tt]|[Ll][Oo][Gg][Ii][Nn]|[Rr][Ee][Mm][Ee][Mm][Bb][Ee][Rr]|[Ss][Ee][Cc][Rr][Ee][Tt]|[Pp][Aa][Ss][Ss])[!#$%&'*+.^_`|~0-9A-Za-z-]{0,64}=(?![$<{%\\[])[^\\s;,\"'\\\\]{4}|[!#$%&'*+.^_`|~0-9A-Za-z-]{1,64}=(?=[^\\s;,\"'\\\\]{0,128}\\d)(?=[^\\s;,\"'\\\\]{0,128}[a-z])(?=[^\\s;,\"'\\\\]{0,128}[A-Z])[^\\s;,\"'\\\\]{16}))([!#$%&'*+.^_`|~0-9A-Za-z-]{1,64}=[^\\r\\n]{4,})",
            "flags": "g",
            "secret": 2
        },
        {
            "id": "authorization-header",
            "kind": "auth-header",
            "pattern": "\\b(Authorization[ \\t]*:[ \\t]*(?:Bearer|Basic|Token|Bot)[ \\t]+)([^\\s'\\\"]{16,})",
            "flags": "gi",
            "secret": 2,
            "placeholders": true
        },
        {
            "id": "bearer-token",
            "kind": "auth-header",
            "pattern": "\\b([Bb]earer[ \\t]+)(?=[A-Za-z0-9._~+/=%-]*\\d|(?=[A-Za-z0-9._~+/=%-]*[A-Z])(?=[A-Za-z0-9._~+/=%-]*[a-z])[A-Za-z0-9._~+/=%-]{32})([A-Za-z0-9._~+/=%-]{16,})",
            "flags": "g",
            "secret": 2,
            "placeholders": true
        },
        {
            "id": "quoted-field",
            "kind": "secret",
            "pattern": "([\\\"'])([A-Za-z_][A-Za-z0-9_.-]{0,63})\\1[ \\t]*:[ \\t]*([\\\"'])((?:(?!\\3)[^\\\\\\n]|\\\\.)*)\\3",
            "flags": "g",
            "secret": 4,
            "head": "([\\\"'])([A-Za-z_][A-Za-z0-9_.-]{0,63})\\1[ \\t]*:[ \\t]*[\\\"']",
            "name": 2,
            "minLength": 8,
            "placeholders": true
        },
        {
            "id": "assignment",
            "kind": "secret",
            "pattern": "(?<![A-Za-z0-9_.]|[A-Za-z0-9_]-)((?:[A-Za-z_][A-Za-z0-9_]*[.-])*[A-Za-z_][A-Za-z0-9_]*)[ \\t]*[:=][ \\t]*(?:\\\"([^\\\"\\n]*)\\\"|'([^'\\n]*)'|(\\$\\{[^}\\n]*\\}|\\{\\{[^}\\n]*\\}\\}|\\[redacted(?::[a-z-]+)?\\]|[^\\s\\\"'&;,)\\]}<>]+))",
            "flags": "g",
            "secret": [
                2,
                3,
                4
            ],
            "head": "(?<![A-Za-z0-9_.]|[A-Za-z0-9_]-)((?:[A-Za-z_][A-Za-z0-9_]*[.-])*[A-Za-z_][A-Za-z0-9_]*)[ \\t]*[:=][ \\t]*",
            "name": 1,
            "minLength": 8,
            "placeholders": true
        },
        {
            "id": "prose-password",
            "kind": "secret",
            "pattern": "\\b(?:pass(?:word|code|phrase)(?:\\s+(?:for|of|on|at|to|in)(?:\\s+[\\w.@-]{1,40}){1,3})?(?:\\s+(?:is|was)(?:\\s*:)?(?:\\s+(?:now|still|just|set\\s+to|changed\\s+to|reset\\s+to))?\\s+|\\s*[:=]\\s*)[\"'`\\u2018\\u201c]?(?!\\$[({]|\\[redacted)((?=[^\\s\"'`\\u2018\\u2019\\u201c\\u201d]{0,127}?(?:\\d|[!@#$%^&*](?=[^\\s\"'`\\u2018\\u2019\\u201c\\u201d]{0,127}?[A-Za-z0-9])))[^\\s\"'`\\u2018\\u2019\\u201c\\u201d]{5,127}[^\\s\"'`\\u2018\\u2019\\u201c\\u201d.,;:!?)]|\\d{4,12}(?=[.,;:!?)]*(?:[\\s\"'`\\u2018\\u2019\\u201c\\u201d]|$)))|pin(?:\\s+(?:code|number))?(?:\\s+(?:for|of|on|at|to|in)(?:\\s+[\\w.@-]{1,40}){1,3})?(?:\\s+(?:is|was)(?:\\s*:)?(?:\\s+(?:now|still|just|set\\s+to|changed\\s+to|reset\\s+to))?\\s+|\\s*[:=]\\s*)[\"'`\\u2018\\u201c]?(\\d{4,12}(?=[.,;:!?)]*(?:[\\s\"'`\\u2018\\u2019\\u201c\\u201d]|$))))",
            "flags": "gi",
            "secret": [
                1,
                2
            ],
            "minLength": 4,
            "placeholders": true
        },
        {
            "id": "bcrypt-hash",
            "kind": "password-hash",
            "pattern": "\\$2[aby]?\\$\\d{2}\\$[./A-Za-z0-9]{53}",
            "flags": "g",
            "secret": 0
        }
    ]
};
