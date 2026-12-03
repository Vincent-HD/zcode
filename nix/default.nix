{ pkgs, self }:

let
  version = "0.1.14-nightly.20261203.5664";
  appImageHash = "sha256-+5TtEVP6Ere1nVTtJ06xyHhOlIXvXmV8CAs0ImxJPv0=";
  macZipHash = "sha256-NbmPeBacsz/bMXWoo8Evx3popxx4WYBjF90+dljZnaw=";
  upstreamSourceHash = "sha256-LZK5BWqv6iOgZ1AQAGpV0oO6EvJFGeXg98ovcJQhXFc=";
  pnpmDepsHash = "sha256-1h+HXZMdWQxvDGZk3WG4ynaSzrcus0eXBaw67K3OOTo=";
  spdxLicenseListVersion = "v3.28.0";
  spdxLicenseListRevision = "c4a7237ec8f4654e867546f9f409749300f1bf4c";

  upstreamSource = pkgs.fetchFromGitHub {
    owner = "pingdotgg";
    repo = "t3code";
    rev = "v${version}";
    hash = upstreamSourceHash;
  };

  spdxLicenseList = pkgs.fetchFromGitHub {
    owner = "spdx";
    repo = "license-list-data";
    rev = spdxLicenseListRevision;
    hash = "sha256-FbeeEBAg9ih6DkAsXdU6ruZwkC7A2u2zYBvblpl54q0=";
  };

  rendererServer = pkgs.callPackage ./renderer-server.nix {
    src = self;
    inherit
      version
      pnpmDepsHash
      upstreamSource
      spdxLicenseList
      spdxLicenseListVersion
      ;
  };
in
# The renderer and server are platform-independent JavaScript; only the upstream
# Electron runtime that carries them differs between Linux and macOS.
if pkgs.stdenv.hostPlatform.isDarwin then
  pkgs.callPackage ./z-code-darwin.nix {
    inherit
      version
      macZipHash
      upstreamSourceHash
      rendererServer
      ;
  }
else
  pkgs.callPackage ./z-code.nix {
    inherit
      version
      appImageHash
      upstreamSourceHash
      rendererServer
      ;
  }
