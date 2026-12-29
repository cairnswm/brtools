# Commit messages

Do not use prefixes such as `feat:`, `bug:`, `fix:` or `chore:`.

Line 1: what we were trying to do, in one plain sentence. State the goal, not a list of changes.
When working from a conversation, this usually comes from its first request. Otherwise work it out from the changes.

Then a blank line, then one line for each changed file saying what changed and why:

    <file path>: <what changed>, so that <why>

With 10 or more changed files, write one line for each group of related files instead.

Example:

    Show users when their access key is invalid so they are not left stuck.

    src/pages/HomePage.jsx: show the key box when the saved key fails, so that it can be corrected
    src/utils/accessKey.ts: add the key check, so that every screen judges a key the same way
