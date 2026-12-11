# Interfaces (baseline 616dca746d690485904a932d4ad28117bcfbb780)

Relied on by the sibling targets (snapshot, judges, oracle, workflow, acceptance) and the website.
Paths are relative to `operator/`. Adapter modules (viem/x402) are marked *adapter*.

## Module exports
- `service/src/chain.mjs` (*adapter*): `ABI`, `createChain`
- `service/src/envelope.mjs`: `LIMITS`, `envelope`, `checkGoal`, `goalEnvelope`, `oracleEnvelope`
- `service/src/evidence.mjs`: `matchSubmission`, `adapter`, `checkSeparation`, `NO_PROVENANCE_SOURCE`, `checkProvenance`, `collect`
- `service/src/imd.mjs`: `createImd`
- `service/src/judging.mjs`: `createJudging`
- `service/src/owner.mjs` (*adapter*): `startProposal`, `bindProposal`, `setupProposals`
- `service/src/payment.mjs` (*adapter*): `checkQuote`, `feeView`, `preparePayment`, `approveQuote`, `submission`
- `service/src/readiness.mjs`: `FIXED_GATES`, `readiness`
- `service/src/rpc.mjs`: `createRpc`
- `service/src/server.mjs`: `createApi`
- `service/src/store.mjs`: `openStore`
- `service/src/util.mjs`: `ServiceError`, `fail`, `ensure`, `sha256`, `secret`, `lower`, `UUID`, `canon`, `json`, `loadConfig`
- `judging/aggregate/evidence.mjs`: `API_ORIGIN`, `requireEvidence`, `goalRoutes`, `validateStatus`, `reconcilePages`, `fetchPublicGoal`
- `judging/aggregate/fixture.mjs`: `fixtureWallet`, `fixture`
- `judging/aggregate/index.mjs`: `VERSION`, `sha256`, `rankExpanded`, `aggregateFixture`, `aggregateFromService`, `fetchPublicGoal`
- `judging/protocol/ethereum.mjs`: `keccak256`, `requireThat`, `uint`, `hex`, `word`, `hashWords`
- `judging/protocol/index.mjs`: `verifySnapshot`, `projectionDocument`, `projectionHash`, `encodeScores`, `decodeScores`, `encodeReport`, `decodeReport`, `evaluateGoal`, `keccak256`
- `judging/protocol/terms.mjs`: `CUTOFF`, `MAX_WISHES`, `MAX_REPORT_BYTES`, `REPORT_SCHEMA`, `PROJECTION_SCHEMA`, `TASK_KEYS`, `FAILURE_WORD`, `TASK_TEMPLATE`, `TEMPLATE_HASH`, `QUESTION`, `DEFINITIONS`, `PANEL_TERMS`, `ORACLE_PANEL`, `MAX_PANEL_SIZE`, `PRODUCTION_SIGNER`, `goalHexToUuid`, `goalUuidToHex`, `attemptContext`, `winnerCount`, `binding`, `questionDocument`, `questionHash`, `oracleRequest`, `frozenTerms`, `frozenRulesHash`, `buildGoal`, `answerWords`, `failureWords`, `encodeAnswer`

## Service routes (`service/src/server.mjs`)
| Method | Path | Handler |
|---|---|---|
| GET | /v1/health | `{ ok, journal: store.verifyJournal() }` |
| GET | /v1/readiness | readiness gates (`readiness.mjs`) |
| GET | /v1/status | chain status + `paidActionsEnabled` |
| POST | /v1/judging-requests | `judging.request()` (creates unsigned Goal request) |
| GET | /v1/judging-requests/:uuid | `judging.get(id)` |
| POST | /v1/judging-requests/:uuid/approve | `judging.approve(id, body)` |
| POST | /v1/judging-requests/:uuid/payment-signature | `judging.signPayment(id, body)` (owner wallet signs in browser) |
| POST | /v1/judging-requests/:uuid/submit | `judging.submit(id, body)` |
| GET | /v1/results | aggregated results |
| GET | /v1/settlement | `judging.settlement()` unsigned settlement proposal |
| GET | /v1/projections/:sha256.json | stored snapshot projection blob |
| GET | /v1/evidence/:sha256.json | stored results evidence blob |

POSTs are accepted only from `config.siteOrigins`; full API in `docs/service/API.md`.

## File schemas
- `service/config/mainnet.json`: chainId, contract, owner, RPC list, siteOrigins, paidActionsEnabled.
- `judging/protocol/vectors.json`: protocol test vectors (report encoding, bindings, hashes).
- `docs/owner/setup-proposals.json`: `{ warning, ready, openGates[], block{number,timestamp,hash,parentHash}, simulation, signer, rulesHash, ... }`.
- Judging protocol and aggregation: `docs/judging/PROTOCOL.md`, `docs/judging/AGGREGATION.md`
  (scores sincerity 0..40, originality 0..30, positive impact 0..30; rank by sum, ties by ascending entry ID).

## Unsigned-proposal shape (`service/src/owner.mjs`)
    { status: 'proposal, not sent', chainId, from: config.owner, to: config.contract, value: '0x0',
      functionName, data /* ABI calldata */, note }
The owner reviews and signs; the service never holds an owner key and never broadcasts.

## Production gates still open (from setup-proposals.json)
goal-admission, distinct-judges, judge-provenance, terminal-failure, oracle-panel, panel-separation,
signer-continuity, service-hosting, onchain-terms. Sales stay closed until they pass.
