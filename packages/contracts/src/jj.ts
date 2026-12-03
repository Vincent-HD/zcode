import * as Schema from "effect/Schema";
import { ProjectId } from "./baseSchemas.ts";

export const JjCommitId = Schema.String.check(Schema.isPattern(/^[0-9a-f]{40}$/));
export const JjChangeId = Schema.String.check(Schema.isPattern(/^[k-z]{32}$/));
export const JjOperationId = Schema.String.check(Schema.isPattern(/^[0-9a-f]{128}$/));
export const JjWorkspaceIdentity = Schema.Struct({
  workspaceRoot: Schema.String,
  repositoryPath: Schema.String,
  workspaceId: Schema.String,
});
export type JjWorkspaceIdentity = typeof JjWorkspaceIdentity.Type;
export const JjChangedFile = Schema.Struct({
  path: Schema.String,
  status: Schema.Literals(["added", "modified", "removed", "renamed", "copied"]),
});
export type JjChangedFile = typeof JjChangedFile.Type;
export const JjSignature = Schema.Struct({
  name: Schema.String,
  email: Schema.String,
  timestamp: Schema.String,
});
export type JjSignature = typeof JjSignature.Type;

const flag = Schema.optionalKey(Schema.Boolean);
const names = Schema.optionalKey(Schema.Array(Schema.String));
export const JjLogEdge = Schema.Struct({ commitId: JjCommitId, elided: flag });
export type JjLogEdge = typeof JjLogEdge.Type;
/** One graph row. False flags and empty lists are omitted to keep remote payloads small. */
export const JjLogRow = Schema.Struct({
  commitId: JjCommitId,
  changeId: JjChangeId,
  parentIds: Schema.Array(JjCommitId),
  /** Present only when a parent is outside the revset: graph edges to the nearest visible ancestors. */
  edges: Schema.optionalKey(Schema.Array(JjLogEdge)),
  /** Some ancestry leaves the revset without reaching a visible ancestor. */
  edgesTruncated: flag,
  summary: Schema.String,
  author: JjSignature,
  changePrefixLength: Schema.Number,
  commitPrefixLength: Schema.Number,
  /** Set only for divergent changes, rendered as `change/offset`. */
  changeOffset: Schema.optionalKey(Schema.Number),
  current: flag,
  immutable: flag,
  conflict: flag,
  empty: flag,
  divergent: flag,
  hidden: flag,
  root: flag,
  bookmarks: names,
  remoteBookmarks: names,
  tags: names,
  workingCopies: names,
});
export type JjLogRow = typeof JjLogRow.Type;
export const JjRevisionDetails = Schema.Struct({
  commitId: JjCommitId,
  changeId: JjChangeId,
  description: Schema.String,
  author: JjSignature,
  committer: JjSignature,
  files: Schema.Array(JjChangedFile),
  filesTruncated: Schema.Boolean,
  conflictPaths: Schema.Array(Schema.String),
});
export type JjRevisionDetails = typeof JjRevisionDetails.Type;
// Control characters cannot be quoted safely into jj template string literals.
export const JjRevset = Schema.String.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(1000),
  Schema.isPattern(/^[^\u0000-\u001f\u007f]+$/),
);
export const JjLogLimit = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 2000 }));
export const JjLogView = Schema.Struct({
  revset: Schema.optionalKey(JjRevset),
  limit: Schema.optionalKey(JjLogLimit),
});
export type JjLogView = typeof JjLogView.Type;
export const JjHistoryStep = Schema.Struct({
  description: Schema.String,
  /** Later changes, usually working-copy edits, would conflict with reverting it. */
  blocked: Schema.optionalKey(Schema.Boolean),
});
export type JjHistoryStep = typeof JjHistoryStep.Type;
/** The working copy or one of its mutable ancestors, with the files it changes. */
export const JjSourceControlGroup = Schema.Struct({
  /** `@`, `@-1`, or `@-2^1` for the parents of a merge. */
  position: Schema.String,
  commitId: JjCommitId,
  changeId: JjChangeId,
  parentIds: Schema.Array(JjCommitId),
  changePrefixLength: Schema.Number,
  summary: Schema.String,
  conflict: flag,
  empty: flag,
  /** Its only parent is mutable, so its files can squash into it. */
  squashable: flag,
  files: Schema.Array(JjChangedFile),
  filesTruncated: flag,
  conflictPaths: names,
});
export type JjSourceControlGroup = typeof JjSourceControlGroup.Type;
/** A `revset-aliases` entry from the workspace config; `name` may take parameters, as in `user(x)`. */
export const JjRevsetAlias = Schema.Struct({ name: Schema.String, definition: Schema.String });
export type JjRevsetAlias = typeof JjRevsetAlias.Type;
/** Where the working copy sits: the nearest bookmark or trunk below it, and the work on top. */
export const JjLocation = Schema.Struct({
  bookmark: Schema.optionalKey(Schema.String),
  /** That base is trunk, or one of its ancestors. */
  trunk: Schema.Boolean,
  /** Revisions with changes above the base, up to and including the working copy. */
  ahead: Schema.Number,
});
export type JjLocation = typeof JjLocation.Type;
export const JjPanelReady = Schema.Struct({
  status: Schema.Literal("ready"),
  cwd: Schema.String,
  workspaceIdentity: JjWorkspaceIdentity,
  operationId: JjOperationId,
  /** What Undo and Redo would revert in this workspace. */
  undo: Schema.optionalKey(JjHistoryStep),
  redo: Schema.optionalKey(JjHistoryStep),
  workingCopyCommitId: JjCommitId,
  /** The working copy then up to ten mutable ancestors, independent of the revset. */
  sourceControl: Schema.Array(JjSourceControlGroup),
  /** The effective revset: the requested one, or the workspace's `revsets.log`. */
  revset: Schema.String,
  revsetAliases: Schema.Array(JjRevsetAlias),
  /** False when the workspace has no Git worktree beside it, so Git tools cannot see it. */
  colocated: Schema.Boolean,
  /** Rows start at this log index: 0 replaces the client's rows, otherwise they append. */
  offset: Schema.Number,
  rows: Schema.Array(JjLogRow),
  hasMore: Schema.Boolean,
  remotes: Schema.Array(Schema.String),
  /** Every local bookmark, and remote ones as `name@remote`, for revset completion. */
  bookmarkNames: Schema.optionalKey(Schema.Array(Schema.String)),
  location: Schema.optionalKey(JjLocation),
});
export type JjPanelReady = typeof JjPanelReady.Type;
export const JjPanelSnapshot = Schema.Union([
  JjPanelReady,
  Schema.Struct({
    status: Schema.Literal("unchanged"),
    cwd: Schema.String,
    operationId: JjOperationId,
  }),
  Schema.Struct({
    status: Schema.Literal("unavailable"),
    cwd: Schema.String,
    reason: Schema.Literals(["missing-executable", "not-jj-workspace"]),
  }),
]);
export type JjPanelSnapshot = typeof JjPanelSnapshot.Type;
export const JjGetPanelInput = Schema.Struct({
  cwd: Schema.String,
  ...JjLogView.fields,
  /** With the client's row count, the server skips the log read when the operation has not moved. */
  knownOperationId: Schema.optionalKey(JjOperationId),
  loadedCount: Schema.optionalKey(Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))),
});
export type JjGetPanelInput = typeof JjGetPanelInput.Type;
export const JjGetRevisionInput = Schema.Struct({ cwd: Schema.String, commitId: JjCommitId });
export const JjInitWorkspaceInput = Schema.Struct({ cwd: Schema.String });
export type JjInitWorkspaceInput = typeof JjInitWorkspaceInput.Type;
export type JjGetRevisionInput = typeof JjGetRevisionInput.Type;
const contextFields = {
  cwd: Schema.String,
  workspaceIdentity: JjWorkspaceIdentity,
  expectedOperationId: JjOperationId,
};
// The view shapes the panel page returned with the mutation result.
const mutationFields = { ...contextFields, view: Schema.optionalKey(JjLogView) };
export const JjDescribeInput = Schema.Struct({
  ...mutationFields,
  revisionCommitId: JjCommitId,
  description: Schema.String,
});
export type JjDescribeInput = typeof JjDescribeInput.Type;
export const JjSquashMessagePolicy = Schema.Union([
  Schema.Struct({ type: Schema.Literal("keep-destination") }),
  Schema.Struct({ type: Schema.Literal("replace"), description: Schema.String }),
]);
// These are exact workspace-relative files, never fileset expressions or directories.
export const JjFilePath = Schema.String.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(4096),
  Schema.isPattern(
    /^(?!\/)(?![A-Za-z]:)(?![\s\S]*[\\\0])(?![\s\S]*(?:^|\/)(?:\.\.?|\.jj|\.git)(?:\/|$))(?![\s\S]*\/\/)(?![\s\S]*\/$)[\s\S]+$/,
  ),
);
const paths = Schema.Array(JjFilePath).check(Schema.isMinLength(1), Schema.isMaxLength(256));
const commitIds = Schema.Array(JjCommitId).check(Schema.isMinLength(1), Schema.isMaxLength(32));
export const JjBookmarkName = Schema.String.check(
  Schema.isPattern(/^[A-Za-z0-9_][A-Za-z0-9._/-]{0,255}$/),
);
/** Undescribed heads no workspace, bookmark or tag keeps: mostly working copies of forgotten workspaces. */
export const JJ_ORPHAN_REVSET =
  'visible_heads() & mutable() & description(exact:"") ~ working_copies() ~ bookmarks() ~ remote_bookmarks() ~ tags()';
export const JJ_STACKS_DAYS = 14;
/**
 * Your lines of work from the last `days`: their newest revisions and where they fork from. Tips
 * are your recent commits and the workspaces' working copies; teammates' and stale branches stay out.
 */
export const jjStacksRevset = (days: number = JJ_STACKS_DAYS) => {
  const tips = `heads((mutable() & (mine() | working_copies()) & committer_date(after:"${days} days ago")) ~ (empty() ~ working_copies() ~ bookmarks()))`;
  const revisions = `(ancestors(${tips}, 4) & mutable())`;
  return `trunk() | ${revisions} | parents(roots(${revisions}))`;
};
export const JjRunAction = Schema.Union([
  Schema.Struct({ type: Schema.Literal("new"), parentCommitIds: commitIds }),
  Schema.Struct({ type: Schema.Literal("commit"), description: Schema.String }),
  Schema.Struct({ type: Schema.Literal("edit"), revisionCommitId: JjCommitId }),
  Schema.Struct({
    type: Schema.Literal("insert"),
    revisionCommitIds: commitIds,
    position: Schema.Literals(["before", "after"]),
  }),
  Schema.Struct({
    type: Schema.Literal("squash"),
    sourceCommitId: JjCommitId,
    destinationCommitId: JjCommitId,
    mode: Schema.Literals(["into", "onto"]),
    paths: Schema.optionalKey(paths),
    messagePolicy: Schema.optionalKey(JjSquashMessagePolicy),
  }),
  Schema.Struct({
    type: Schema.Literal("absorb"),
    revisionCommitId: JjCommitId,
    paths: Schema.optionalKey(paths),
  }),
  Schema.Struct({
    type: Schema.Literal("rebase"),
    revisionCommitId: JjCommitId,
    destinationCommitIds: commitIds,
    mode: Schema.Literals(["revision", "branch"]),
  }),
  Schema.Struct({
    type: Schema.Literal("duplicate"),
    revisionCommitId: JjCommitId,
    destinationCommitIds: Schema.optionalKey(commitIds),
  }),
  Schema.Struct({
    type: Schema.Literal("merge"),
    parentCommitIds: commitIds.check(Schema.isMinLength(2)),
  }),
  Schema.Struct({ type: Schema.Literal("abandon"), revisionCommitIds: commitIds }),
  Schema.Struct({ type: Schema.Literal("restore"), revisionCommitId: JjCommitId, paths }),
  Schema.Struct({ type: Schema.Literal("undo") }),
  Schema.Struct({ type: Schema.Literal("redo") }),
  Schema.Struct({
    type: Schema.Literal("bookmark-set"),
    name: JjBookmarkName,
    revisionCommitId: JjCommitId,
  }),
  Schema.Struct({ type: Schema.Literal("bookmark-delete"), name: JjBookmarkName }),
  Schema.Struct({
    type: Schema.Literal("bookmark-advance"),
    name: JjBookmarkName,
    revisionCommitId: JjCommitId,
  }),
  Schema.Struct({
    type: Schema.Literal("push"),
    bookmarkNames: Schema.Array(JjBookmarkName).check(
      Schema.isMinLength(1),
      Schema.isMaxLength(32),
    ),
    remote: JjBookmarkName,
  }),
  Schema.Struct({ type: Schema.Literal("colocate") }),
  Schema.Struct({ type: Schema.Literal("abandon-orphans") }),
  /** Without a remote, fetches from every remote. */
  Schema.Struct({ type: Schema.Literal("fetch"), remote: Schema.optionalKey(JjBookmarkName) }),
  /**
   * Starts a new change on a revision, a bookmark, or trunk without either. An empty working copy
   * with no bookmark and no description (or just "wip") moves there instead of being left behind.
   */
  Schema.Struct({
    type: Schema.Literal("switch"),
    bookmark: Schema.optionalKey(JjBookmarkName),
    revisionCommitId: Schema.optionalKey(JjCommitId),
  }),
]);
export type JjRunAction = typeof JjRunAction.Type;
export const JjRunActionInput = Schema.Struct({ ...mutationFields, action: JjRunAction });
export type JjRunActionInput = typeof JjRunActionInput.Type;
export const JjGetDiffInput = Schema.Struct({
  ...contextFields,
  revisionCommitId: JjCommitId,
  /** Diffs from this revision to `revisionCommitId` instead of from its parents. */
  fromCommitId: Schema.optionalKey(JjCommitId),
  filePath: Schema.optionalKey(JjFilePath),
});
export type JjGetDiffInput = typeof JjGetDiffInput.Type;
export const JjDiffResult = Schema.Struct({
  diff: Schema.String,
  operationId: JjOperationId,
  commitId: JjCommitId,
  truncated: Schema.Boolean,
});
export type JjDiffResult = typeof JjDiffResult.Type;
export const JjRevertOperationInput = Schema.Struct({
  ...mutationFields,
  receiptId: Schema.String,
  operationId: JjOperationId,
});
export type JjRevertOperationInput = typeof JjRevertOperationInput.Type;
export const JjActionReceipt = Schema.Struct({
  receiptId: Schema.String,
  action: Schema.Literals([
    "describe",
    "squash",
    "revert-operation",
    "new",
    "commit",
    "edit",
    "insert",
    "absorb",
    "rebase",
    "duplicate",
    "merge",
    "abandon",
    "restore",
    "undo",
    "redo",
    "bookmark-set",
    "bookmark-delete",
    "bookmark-advance",
    "push",
    "colocate",
    "abandon-orphans",
    "fetch",
    "switch",
  ]),
  beforeOperationId: JjOperationId,
  operationId: JjOperationId,
  undoAvailable: Schema.Boolean,
});
export type JjActionReceipt = typeof JjActionReceipt.Type;
export const JjMutationResult = Schema.Struct({ panel: JjPanelReady, receipt: JjActionReceipt });
export type JjMutationResult = typeof JjMutationResult.Type;
export const JjGenerateCommitMessageInput = Schema.Struct({
  cwd: Schema.String,
  /** Picks the project's writer model and writing style, as Git's generated commits do. */
  projectId: Schema.optionalKey(ProjectId),
});
export type JjGenerateCommitMessageInput = typeof JjGenerateCommitMessageInput.Type;
export const JjGenerateCommitMessageResult = Schema.Struct({ message: Schema.String });
export type JjGenerateCommitMessageResult = typeof JjGenerateCommitMessageResult.Type;
export class JjPanelError extends Schema.TaggedError<JjPanelError>()("JjPanelError", {
  reason: Schema.Literals([
    "unavailable",
    "stale-state",
    "workspace-mismatch",
    "invalid-target",
    "invalid-path",
    "invalid-revset",
    "immutable",
    "conflicted",
    "invalid-receipt",
    "no-history",
    "history-blocked",
    "concurrent-operation",
    "command-failed",
    "invalid-output",
  ]),
  /** jj's own error line, when one explains the failure. */
  detail: Schema.optionalKey(Schema.String),
}) {
  override get message(): string {
    return this.detail ? `Jujutsu: ${this.detail}` : `Jujutsu panel: ${this.reason}.`;
  }
}
