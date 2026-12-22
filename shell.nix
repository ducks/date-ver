{ pkgs ? import <nixpkgs> {} }:

pkgs.mkShell {
  name = "datever";
  packages = with pkgs; [
    gnumake git coreutils diffutils findutils gnused nodejs
    (python3.withPackages (p: [ p.markdown p.html5lib p.jsonschema ]))
  ];
}
