# IMD Christmas Tree operator toolkit

Operator workflow for the deployed Tree on Ethereum mainnet
`0xfe324945bf6dd21f293cfadeabf2515a76874055` (owner `0x48E4E74fE1d0c14404cEB57B9fec5b21329C6ec9`).
Deployed code and economics are fixed; nothing here deploys, buys or broadcasts to mainnet.
Every fixture and mock is labelled as such.

## Layout
- `service/`, `judging/`, `contracts/`, `docs/judging`, `docs/service`, `docs/owner`: imported unchanged
  from the baseline (see `SOURCE.json`, which pins revision and sha256 of each file).
  `service/.gitignore` is not imported (dotfile with ignore rules only).
- `contracts/lib/forge-std/`: forge-std v1.9.7 `src/` as plain files (MIT/Apache-2.0), not a submodule.
- `contracts/test/Runtime.t.sol`: deploys the Tree with the mainnet constructor argument and asserts
  runtime code hash `0xca2246b2…b6f5`, 19,486 bytes.
- `tools/check.mjs`: phases `seed`, `snapshot`, `judges`, `oracle`, `workflow`, `acceptance`.
- `docs/interfaces.md`: the interfaces sibling targets and the website rely on.

## Checks (Node 22+, Foundry; no install, no network)
    node operator/tools/check.mjs seed
Set `IMD_SOLC=/path/to/solc-0.8.30` if Foundry cannot fetch solc 0.8.30 itself (e.g. offline or aarch64).
Later phases run `operator/test/<phase>/*.test.mjs` with `node --test` and fail while tests are absent,
skipped or todo; `oracle` also runs `contracts/test/oracle/**` and `acceptance` all Foundry tests.

## Adapters (not loaded by checks)
`service/src/{payment,owner,chain,attestation}.mjs` import viem / x402. To run the live service:

    cd operator/service && npm ci     # installs viem 2.58.10, @x402/core 2.28.0, @x402/evm 2.28.0

Do not commit `node_modules/`, `data/`, `out/` or `cache/`.
