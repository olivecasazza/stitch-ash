{
  description = "STITCH AND ASH preview site — Astro 5 + Cloudflare Pages";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    {
      self,
      nixpkgs,
      flake-utils,
    }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = nixpkgs.legacyPackages.${system};
        nodePackages = with pkgs; [
          nodejs_22
          pnpm
        ];
        shopifyTools = with pkgs; [
          curl
          git
          jq
          sops
          yq-go
        ];
        catalogRunner =
          mode:
          pkgs.writeShellApplication {
            name = "shopify-catalog-${mode}";
            runtimeInputs = nodePackages ++ shopifyTools;
            text = ''
              set -euo pipefail

              ROOT_DIR=$(git rev-parse --show-toplevel)
              NIXLAB_DIR="''${NIXLAB_DIR:-$ROOT_DIR/../nixlab}"
              SHOPIFY_SECRET_FILE="''${SHOPIFY_SECRET_FILE:-$NIXLAB_DIR/secrets/shopify.yaml}"

              # shellcheck disable=SC2050
              if [ "${mode}" = "validate" ]; then
                cd "$ROOT_DIR"
                pnpm install --frozen-lockfile
                pnpm catalog:validate
                exit 0
              fi

              if [ -z "''${SHOPIFY_CLIENT_ID:-}" ] || [ -z "''${SHOPIFY_CLIENT_SECRET:-}" ]; then
                if [ ! -f "$SHOPIFY_SECRET_FILE" ]; then
                  echo "ERROR: Shopify SOPS secret not found at $SHOPIFY_SECRET_FILE" >&2
                  echo "Set SHOPIFY_SECRET_FILE=/path/to/shopify.yaml or NIXLAB_DIR=/path/to/nixlab." >&2
                  exit 1
                fi
                SHOPIFY_CLIENT_ID=$(sops -d "$SHOPIFY_SECRET_FILE" | yq -r '.SHOPIFY_CLIENT_ID // ""')
                SHOPIFY_CLIENT_SECRET=$(sops -d "$SHOPIFY_SECRET_FILE" | yq -r '.SHOPIFY_CLIENT_SECRET // ""')
              fi
              SHOPIFY_STORE_DOMAIN="''${SHOPIFY_STORE_DOMAIN:-stitch-and-ash.myshopify.com}"

              if [ -z "$SHOPIFY_CLIENT_ID" ] || [ -z "$SHOPIFY_CLIENT_SECRET" ]; then
                echo "ERROR: SHOPIFY_CLIENT_ID/SHOPIFY_CLIENT_SECRET missing in $SHOPIFY_SECRET_FILE" >&2
                exit 1
              fi

              TOKEN_RESPONSE=$(curl --fail-with-body --silent --show-error \
                --request POST \
                --header 'Content-Type: application/json' \
                --data "$(jq -nc \
                  --arg client_id "$SHOPIFY_CLIENT_ID" \
                  --arg client_secret "$SHOPIFY_CLIENT_SECRET" \
                  '{client_id: $client_id, client_secret: $client_secret, grant_type: "client_credentials"}')" \
                "https://$SHOPIFY_STORE_DOMAIN/admin/oauth/access_token")

              export SHOPIFY_ADMIN_ACCESS_TOKEN
              SHOPIFY_ADMIN_ACCESS_TOKEN=$(printf '%s' "$TOKEN_RESPONSE" | jq -r '.access_token // empty')
              export SHOPIFY_ADMIN_STORE_DOMAIN="$SHOPIFY_STORE_DOMAIN"

              if [ -z "$SHOPIFY_ADMIN_ACCESS_TOKEN" ]; then
                echo "ERROR: Shopify token endpoint returned no access_token" >&2
                exit 1
              fi

              cd "$ROOT_DIR"
              pnpm install --frozen-lockfile
              pnpm catalog:${mode}
            '';
          };
        shopifyEnv = pkgs.writeShellApplication {
          name = "shopify-env";
          runtimeInputs = nodePackages ++ shopifyTools;
          text = ''
            set -euo pipefail
            ROOT_DIR=$(git rev-parse --show-toplevel)
            cd "$ROOT_DIR"
            pnpm install --frozen-lockfile
            pnpm shopify:doctor "$@"
          '';
        };
        buildPages = pkgs.writeShellApplication {
          name = "build-pages";
          runtimeInputs = nodePackages;
          text = ''
            set -euo pipefail
            ROOT_DIR=$(git rev-parse --show-toplevel)
            cd "$ROOT_DIR"
            pnpm install --frozen-lockfile
            pnpm build
          '';
        };
        # The sandbox has no network, so the packages come from a pinned fetch
        # of pnpm-lock.yaml. When the lockfile changes, set `hash` to the value
        # the failing build prints.
        pnpmDeps = pkgs.fetchPnpmDeps {
          pname = "stitch-and-ash-web";
          version = "0";
          src = self;
          fetcherVersion = 3;
          hash = "sha256-G5eNwdcy5DHvDaasfiS+krWianXX3X0FzA1A1fiPPUI=";
        };
        pnpmCheck =
          pname: tools: command:
          pkgs.stdenvNoCC.mkDerivation {
            inherit pname pnpmDeps;
            version = "0";
            src = self;
            nativeBuildInputs = nodePackages ++ [ pkgs.pnpmConfigHook ] ++ tools;
            buildPhase = command;
            installPhase = "touch $out";
            dontFixup = true;
          };
      in
      {
        devShells.default = pkgs.mkShell {
          # `pnpm pictures` draws with chromium
          buildInputs = nodePackages ++ shopifyTools ++ pkgs.lib.optional pkgs.stdenv.isLinux pkgs.chromium;

          shellHook = ''
            export PATH="$PWD/node_modules/.bin:$PATH"
            echo "STITCH AND ASH dev shell ready"
            echo "  node: $(node --version)"
            echo "  pnpm: $(pnpm --version)"
            echo "  wrangler: $(wrangler --version 2>/dev/null || echo 'run pnpm install first')"
          '';
        };

        apps = {
          catalog-validate = {
            type = "app";
            program = "${catalogRunner "validate"}/bin/shopify-catalog-validate";
          };
          catalog-pull = {
            type = "app";
            program = "${catalogRunner "pull"}/bin/shopify-catalog-pull";
          };
          catalog-plan = {
            type = "app";
            program = "${catalogRunner "plan"}/bin/shopify-catalog-plan";
          };
          catalog-apply = {
            type = "app";
            program = "${catalogRunner "apply"}/bin/shopify-catalog-apply";
          };
          shopify-doctor = {
            type = "app";
            program = "${shopifyEnv}/bin/shopify-env";
          };
          tracking-plan = {
            type = "app";
            program = "${pkgs.writeShellApplication {
              name = "shopify-tracking-plan";
              runtimeInputs = nodePackages ++ shopifyTools;
              text = ''
                set -euo pipefail
                ROOT_DIR=$(git rev-parse --show-toplevel)
                NIXLAB_DIR="''${NIXLAB_DIR:-$ROOT_DIR/../nixlab}"
                SHOPIFY_SECRET_FILE="''${SHOPIFY_SECRET_FILE:-$NIXLAB_DIR/secrets/shopify.yaml}"

                if [ ! -f "$SHOPIFY_SECRET_FILE" ]; then
                  echo "ERROR: Shopify SOPS secret not found at $SHOPIFY_SECRET_FILE" >&2
                  exit 1
                fi

                SHOPIFY_CLIENT_ID=$(sops -d "$SHOPIFY_SECRET_FILE" | yq -r '.SHOPIFY_CLIENT_ID // ""')
                SHOPIFY_CLIENT_SECRET=$(sops -d "$SHOPIFY_SECRET_FILE" | yq -r '.SHOPIFY_CLIENT_SECRET // ""')
                SHOPIFY_STORE_DOMAIN="''${SHOPIFY_STORE_DOMAIN:-stitch-and-ash.myshopify.com}"

                TOKEN_RESPONSE=$(curl --fail-with-body --silent --show-error \
                  --request POST \
                  --header 'Content-Type: application/json' \
                  --data "$(jq -nc --arg client_id "$SHOPIFY_CLIENT_ID" --arg client_secret "$SHOPIFY_CLIENT_SECRET" '{client_id: $client_id, client_secret: $client_secret, grant_type: "client_credentials"}')" \
                  "https://$SHOPIFY_STORE_DOMAIN/admin/oauth/access_token")

                SHOPIFY_ADMIN_ACCESS_TOKEN=$(printf '%s' "$TOKEN_RESPONSE" | jq -r '.access_token // empty')
                export SHOPIFY_ADMIN_ACCESS_TOKEN
                export SHOPIFY_ADMIN_STORE_DOMAIN="$SHOPIFY_STORE_DOMAIN"

                cd "$ROOT_DIR"
                pnpm install --frozen-lockfile
                pnpm tracking:plan "$@"
              '';
            }}/bin/shopify-tracking-plan";
          };
          tracking-apply = {
            type = "app";
            program = "${pkgs.writeShellApplication {
              name = "shopify-tracking-apply";
              runtimeInputs = nodePackages ++ shopifyTools;
              text = ''
                set -euo pipefail
                ROOT_DIR=$(git rev-parse --show-toplevel)
                NIXLAB_DIR="''${NIXLAB_DIR:-$ROOT_DIR/../nixlab}"
                SHOPIFY_SECRET_FILE="''${SHOPIFY_SECRET_FILE:-$NIXLAB_DIR/secrets/shopify.yaml}"

                if [ ! -f "$SHOPIFY_SECRET_FILE" ]; then
                  echo "ERROR: Shopify SOPS secret not found at $SHOPIFY_SECRET_FILE" >&2
                  exit 1
                fi

                SHOPIFY_CLIENT_ID=$(sops -d "$SHOPIFY_SECRET_FILE" | yq -r '.SHOPIFY_CLIENT_ID // ""')
                SHOPIFY_CLIENT_SECRET=$(sops -d "$SHOPIFY_SECRET_FILE" | yq -r '.SHOPIFY_CLIENT_SECRET // ""')
                SHOPIFY_STORE_DOMAIN="''${SHOPIFY_STORE_DOMAIN:-stitch-and-ash.myshopify.com}"

                TOKEN_RESPONSE=$(curl --fail-with-body --silent --show-error \
                  --request POST \
                  --header 'Content-Type: application/json' \
                  --data "$(jq -nc --arg client_id "$SHOPIFY_CLIENT_ID" --arg client_secret "$SHOPIFY_CLIENT_SECRET" '{client_id: $client_id, client_secret: $client_secret, grant_type: "client_credentials"}')" \
                  "https://$SHOPIFY_STORE_DOMAIN/admin/oauth/access_token")

                SHOPIFY_ADMIN_ACCESS_TOKEN=$(printf '%s' "$TOKEN_RESPONSE" | jq -r '.access_token // empty')
                export SHOPIFY_ADMIN_ACCESS_TOKEN
                export SHOPIFY_ADMIN_STORE_DOMAIN="$SHOPIFY_STORE_DOMAIN"

                cd "$ROOT_DIR"
                pnpm install --frozen-lockfile
                pnpm tracking:apply "$@"
              '';
            }}/bin/shopify-tracking-apply";
          };
          build-pages = {
            type = "app";
            program = "${buildPages}/bin/build-pages";
          };
        };

        formatter = pkgs.nixfmt-rfc-style;

        checks = {
          catalog-validate = pnpmCheck "catalog-validate" [ ] "pnpm catalog:validate";
        }
        // pkgs.lib.optionalAttrs (system == "x86_64-linux") {
          # Draws the close-ups and fails if single threads cannot be seen in them.
          pictures = pnpmCheck "pictures" [ pkgs.chromium ] "HOME=$TMPDIR pnpm pictures --check";
        };
      }
    );
}
