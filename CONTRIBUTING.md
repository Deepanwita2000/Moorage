# Contributing to Moorage

Thanks for wanting to help! Moorage is in heavy development, so every bug report, idea and pull request counts.

## Discuss first

Before you start working on something, **open a thread in [GitHub Discussions](../../discussions)** and describe your idea. This avoids two people building the same thing, or work that doesn't fit where the project is going.

Discussions is also the place to **share ideas for new features**. For bugs, [open an issue](../../issues).

## Workflow

1. **Fork** the repository.
2. **Sync your fork before doing anything.** Every time you start new work, update your branch from the main repository:

   ```bash
   git remote add upstream https://github.com/<owner>/moorage.git   # once
   git fetch upstream
   git rebase upstream/main
   ```

   (Or use **Sync fork** on GitHub, then pull.)
3. **Create a branch.** Any name is fine, as long as it says what you're doing:

   ```bash
   git checkout -b fix-pull-timeout
   ```

4. **Make your changes** in small, focused commits.
5. **Open a pull request** against `main`.

## Commit messages

Keep them short and descriptive. Say *what* changed:

```
Fix pull failing on large layers
Add repo size to details page
```

Avoid messages like `update`, `fix` or `changes`.

## Pull requests

Give your PR a good description:

- **What** you changed
- **Why** (link the discussion or issue)
- **How you tested it**

Keep one PR to one change. Small PRs get reviewed faster.

## Testing

There are **no automated tests yet**. They're coming soon.

Until then, **test your changes carefully by hand** before opening a PR. For example, if you touch push or pull, push and pull a real image end to end. Say in the PR what you tested.

## Server (Django) settings

The server has two settings files:

| File | What it's for | Commit it? |
|---|---|---|
| `base_settings.py` | Shared settings, needed in development **and** production | ✅ Yes |
| `settings.py` | Your local development settings (your own database config, debug options, …) | ❌ **Never** |

- Put only temporary, local things in `settings.py`, like your own PostgreSQL credentials. **Don't push it.**
- If you add a setting that production also needs, add it to `base_settings.py`, with a **safe default or empty value** and a comment explaining what it does. **Never commit real passwords, keys or tokens.**

## TODO comments

If you have an idea about your code that you can't finish now, leave a `TODO` comment for other developers (or your future self):

```python
# TODO: stream the upload instead of reading it into memory
```

## Thank you

Thanks for your support. Every contribution helps Moorage grow. ⚓