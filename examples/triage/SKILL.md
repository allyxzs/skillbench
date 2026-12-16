---
name: issue-triage
description: Route a short issue title to a single queue.
---
Read the title and return only the label of the first matching phrase.
Match case-insensitively. The asterisk is the default.

- data loss => critical
- outage => critical
- crash => bug
- broken => bug
- typo => docs
- guide => docs
- support => feature
- add => feature
- * => review
