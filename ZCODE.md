# Z Code fork rules

Z Code is a personal fork of T3 Code (`origin` = `Vincent-HD/zcode`, `upstream` = `pingdotgg/t3code`).
These rules override the upstream guidance in `AGENTS.md` wherever they conflict.

## Never upstream

Everything in this fork stays personal. Do not open upstream PRs, issues, or discussions, do not
propose fork features or extension points to upstream, and do not shape code for upstream review.

## RULE ZERO: stay out of upstream files

**This is the most important rule of the fork. It outranks convenience, symmetry with upstream code,
and how the feature would be written if we owned the codebase.**

The fork is rebased on upstream constantly, and every line changed in an upstream file is a future
conflict. So the fork lives in its own files, and upstream files only carry a hook into them. The
whole footprint today is 26 upstream files, about 160 added lines and 23 edited ones. It must only
shrink.

`scripts/zcode-upstream-surface.sh` measures the footprint against the merge base with
`upstream/main`. With `--check` it fails when an upstream file is touched without a row in the
table below, grows past its budget, or was deleted or renamed. The fork test script runs it, so CI
gates it. Run it before every commit that goes near an upstream file.

### What counts as upstream

Any file that exists on `upstream/main`. Fork-owned code is everything else:
`apps/server/src/zcode/`, `apps/server/src/jj/`, `apps/web/src/zcode/`,
`apps/web/src/components/jj/`, `packages/contracts/src/zcode*.ts` and `jj*.ts`, `scripts/zcode-*`,
`nix/`, `ZCODE*.md`, and `.github/workflows/zcode-*.yml`. New fork files go there, named so they
can never collide with a file upstream might add.

### How to add or change a feature

Work down this list and stop at the first step that fits.

1. **Zero upstream lines.** Build on a hook the fork already has: a fork RPC goes in
   `packages/contracts/src/zcode-rpc.ts` and `apps/server/src/zcode/`, a right-panel surface in
   `apps/web/src/zcode/right-panel-*`, chat wiring in `useZcodeChatView`, a service in
   `ZcodeServer.layer`. Most features need nothing else.
2. **Reuse what upstream already exposes.** A `data-*` marker, a prop, a variant, a store, an
   exported helper. Example: the jj stack list carries upstream's `data-thread-details-pr-list`
   marker, so the details card leaves it out of its height measure with no upstream edit.
3. **Wrap from outside.** Decorate the upstream function or component in a fork file and swap it
   in at one place, instead of editing its body. Examples: `withZcodeTranslations(loadTranslations)`
   adds the fork's catalogs; `useVscodeTaskPanelProps(upstreamProps)` rewrites a panel's props;
   `JjGitActionsControl` renders around `CheckoutGitActionsControl`.
4. **Append at a declaration site.** Where upstream declares a list, registry, layer, RPC group,
   union, or menu, add one fork entry: an import plus a spread, a layer merge, or one element.
   Never branch in the middle of upstream logic when a declaration site can carry it.
5. **Patch upstream logic.** Last resort. Say so and get sign-off first.

### How to write the hook

- **Add lines, never edit them.** A new line conflicts only when upstream rewrites its
  neighbours; an edited line conflicts whenever upstream touches it. In the budget column, the
  second number (edited or removed upstream lines) is the one to drive to zero.
- Put a fork union member **first** (`| ZcodeRightPanelSurface` on its own line after the `=`), so
  upstream's last member and its semicolon stay untouched.
- One hook per upstream file, and a hook is a call, not logic. Guards read
  `if (isZcode…(x)) return zcode…(x);` and everything else lives in the fork file.
- Pass upstream values into one fork hook or component and take back what to render. Do not
  compute fork state inside an upstream component, store, or hook.
- Never reformat, rename, reorder, or tidy upstream code, and never fix an upstream bug in place
  unless the fork needs the fix to work.

### Files that stay byte-identical

- **Upstream tests.** Test fork behavior in fork-owned test files.
- **Upstream workflows.** They are disabled in the GitHub repository; rerun
  `scripts/zcode-disable-upstream-workflows.sh` after every rebase push, because workflows added
  upstream arrive enabled. Fork CI lives in `.github/workflows/zcode-custom-tests.yml`.
- **Translation catalogs** (`apps/web/src/i18n/translations/*.json`). Fork copy is translated like
  upstream (`docs/internals/14_i18n.md`), but its keys live in
  `apps/web/src/zcode/translations/<locale>.json` and are merged in when a locale loads. After
  adding or changing fork copy, run `scripts/zcode-i18n.sh` (adds new keys in English, drops stale
  ones), then translate the new keys in every locale file. `scripts/zcode-i18n.sh --check` gates
  it. Keys are hashes of the English message, so a GT upgrade that changes the message format or
  hash re-keys every fork entry: map the old entries to the new keys by their English text.
  Never run `vp run i18n:generate` in `apps/web`: it writes fork keys into upstream's catalogs.
  Upstream's `vp run i18n:check` fails here by design, since it expects those keys there.
- **Upstream docs.** Fork documentation goes in `ZCODE-FEATURES.md` and this file.

### Upstream entry points

The complete list of places where the fork touches upstream files, with each file's budget of
added and edited lines. `scripts/zcode-upstream-surface.sh --check` enforces it. Lower a budget
whenever you shrink a patch; raising one needs the sign-off from step 5. After a rebase, these are
the only places to re-check.

| Upstream file                                               | Budget  | Feature              | Entry point                                                                                                                                       |
| ----------------------------------------------------------- | ------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                                                 | +5 -0   | Fork rules           | pointer to this file and to rule zero                                                                                                             |
| `README.md`                                                 | +3 -0   | Fork docs            | pointer to `ZCODE-FEATURES.md` above the original README                                                                                          |
| `packages/contracts/src/rpc.ts`                             | +3 -0   | Jujutsu RPCs         | `...ZCODE_WS_METHODS` in `WS_METHODS`; `...ZCODE_WS_RPCS` in `WsRpcGroup`                                                                         |
| `packages/contracts/src/clientRpcPermissions.ts`            | +2 -0   | Jujutsu RPCs         | `...ZCODE_CLIENT_GUARDED_RPC_SCOPES` in `CLIENT_GUARDED_RPC_SCOPES`                                                                               |
| `packages/contracts/src/environment.ts`                     | +2 -0   | Jujutsu capabilities | `...zcodeEnvironmentCapabilityFields` in `ExecutionEnvironmentCapabilities`                                                                       |
| `packages/contracts/src/index.ts`                           | +1 -0   | Fork contracts       | `export * from "./zcode.ts"`                                                                                                                      |
| `apps/server/src/server.ts`                                 | +8 -0   | Jujutsu services     | `ZcodeServer.layer` merged first into `layerVcs`                                                                                                  |
| `apps/server/src/ws.ts`                                     | +2 -0   | Jujutsu RPCs         | `...(yield* makeZcodeWsHandlers)` in the handler map                                                                                              |
| `apps/server/src/auth/RpcAuthorization.ts`                  | +3 -0   | Jujutsu RPCs         | `...ZCODE_RPC_REQUIRED_SCOPES` in `RPC_REQUIRED_SCOPES`                                                                                           |
| `apps/server/src/observability/RpcInstrumentation.ts`       | +2 -0   | Jujutsu RPCs         | `...ZCODE_RPC_AGGREGATES` in `RPC_AGGREGATES`                                                                                                     |
| `apps/server/src/environment/ServerEnvironment.ts`          | +2 -0   | Jujutsu capabilities | `...ZCODE_ENVIRONMENT_CAPABILITIES` in the descriptor capabilities                                                                                |
| `apps/server/src/vcs/GitVcsDriverCore.ts`                   | +14 -3  | Jujutsu worktrees    | `makeJjWorktrees` in the driver; `jjCheckout` replacing the checkout in `createWorktree`; `forgetRemoved` after a successful `removeWorktree`     |
| `apps/web/src/i18n/initializeI18n.ts`                       | +2 -1   | Fork translations    | `withZcodeTranslations(loadTranslations)` in `initializeGTSPA`                                                                                    |
| `apps/web/src/rightPanelStore.ts`                           | +9 -0   | Jujutsu panel        | `...ZCODE_RIGHT_PANEL_KINDS`; `ZcodeRightPanelSurface` as first union member; fork guard in `singletonSurface`                                    |
| `apps/web/src/closedViewStore.ts`                           | +2 -0   | Jujutsu panel        | fork guard in `isClosedViewEntry`                                                                                                                 |
| `apps/web/src/reopenClosedView.ts`                          | +2 -0   | Jujutsu panel        | workspace guard before the surface checks                                                                                                         |
| `apps/web/src/components/RightPanelTabs.tsx`                | +13 -0  | Jujutsu panel        | `zcodeLaunchers` prop spread into both launcher lists; fork guards in `surfaceTitle` and `SurfaceIcon`                                            |
| `apps/web/src/components/chat/RightPanelSurfaceContent.tsx` | +8 -0   | Jujutsu panel        | `zcode` prop; fork guard rendering `ZcodeRightPanelSurfaceContent`                                                                                |
| `apps/web/src/diffPanelStore.ts`                            | +2 -0   | Jujutsu diff         | `JjDiffPanelSelection` as first member of `DiffPanelSelection`                                                                                    |
| `apps/web/src/components/chat/useRightPanelActions.ts`      | +2 -0   | Jujutsu diff         | `openSelectedJjDiff` line in `addDiffSurface`                                                                                                     |
| `apps/web/src/components/DiffPanel.tsx`                     | +33 -16 | Jujutsu diff         | `useJjDiff` call; `jjDiff` fallbacks in the selection-derived values, scope menu, and empty states. The largest patch in the fork: do not grow it |
| `apps/web/src/components/ChatView.tsx`                      | +23 -1  | All features         | `useZcodeChatView`; `zcode.isJjDiffSelected` in `diffAvailable`; props `zcodeLaunchers`, `zcode`, `usageFooter`                                   |
| `apps/web/src/components/GitActionsControl.tsx`             | +8 -1   | Jujutsu Git actions  | `JjGitActionsControl` wrapping `CheckoutGitActionsControl` in the memo export                                                                     |
| `apps/web/src/components/chat/ThreadDetailsPanel.tsx`       | +3 -1   | VS Code tasks        | `useVscodeTaskPanelProps(upstreamProps)` replacing the component props                                                                            |
| `apps/web/src/components/chat/ChatComposer.tsx`             | +3 -0   | Usage                | `usageFooter` prop                                                                                                                                |
| `apps/web/src/components/chat/TimelineAssistantRows.tsx`    | +2 -0   | Usage                | `AssistantTurnUsage` in `AssistantMessageMeta`                                                                                                    |
