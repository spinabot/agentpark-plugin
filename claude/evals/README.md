# Skill routing evals

These cases check that a request in plain words reaches the right Agent Park skill, and that look-alike requests reach
none. Each skill has two cases that should load it; `negative/` holds four that should load no Agent Park skill (a
conversational "forget it", a git branch switch, a CLAUDE.md note, a general question). Every case allows only the Skill
tool and two turns, so nothing runs after the skill loads, and its grader checks which skill Claude chose.

Run them from the plugin's folder:

    claude plugin eval . --ablation none --runs 1 --no-publish

No setup is needed: in an eval's temporary home Agent Park is not signed in, so the plugin sends nothing and adds nothing,
and the routing is measured from the skills' descriptions alone. Each run is a model call on your own account.
