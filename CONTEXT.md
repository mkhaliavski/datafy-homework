# Volume Review

A page inside Datafy Fleet Manager where a storage analyst inspects cloud volumes and records that a person looked at them. Nothing here changes a volume or anything in AWS.

## Language

### Volumes

**Eligibility**:
Whether Datafy can autoscale a volume: Supported, Pending Setup or Unsupported.
_Avoid_: Status

**AutoScale status**:
A stored label about a volume's autoscaling situation, such as "No AutoScaler" or "Boot Volume". It is independent of **Eligibility**; neither is derived from the other.
_Avoid_: Eligibility reason

**Utilization**:
How full a volume is, as a percentage.
_Avoid_: Usage

**Usage**:
How much of a volume is used, in GiB.
_Avoid_: Utilization

### Comparing

**Comparison**:
The details of two volumes shown side by side, without judging either.
_Avoid_: Score, ranking, match

**Compare mode**:
The state of the volumes table in which the analyst picks the two volumes for a **Comparison**.
_Avoid_: Selection mode, edit mode

### Reviews

**Review**:
The permanent record that a person looked at a volume: its **Review note**, By and Start Time. A volume has at most one.
_Avoid_: Approval, audit

**Review note**:
The text inside a **Review**, holding what the person concluded.
_Avoid_: Comment

**Needs review**:
The state of a volume that has no saved **Review**.
_Avoid_: Unreviewed, pending

**Reviewed**:
The state of a volume that has a saved **Review**.
_Avoid_: Approved, done

**Planned action**:
A recorded intent for a volume: Keep as is, Enable AutoScale, Migrate to gp3 or Delete volume. It changes nothing about the volume and is separate from the **Review**. Not built yet.
_Avoid_: Action, task
