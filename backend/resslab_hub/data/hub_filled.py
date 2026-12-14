"""Mandatory columns that the Hub fills, not the contributor.

`has_sem` says if a ductile fracture specimen has SEM images. The SEM script
writes `yes` in the CSV when it processes the images. A contributor can't know
it, so the README says to leave it `NR`. The database wants a value, so a cell
with no value is stored as the default below.

For the contributor these columns are optional: the validator accepts them
empty, and the form and the agent guide don't ask for them.
"""

# column name -> value stored when the cell has none
HUB_FILLED = {"has_sem": False}


def optional_for_contributor(name: str, nullable: bool) -> bool:
    """True when a contributor may leave the column without a value."""
    return nullable or name in HUB_FILLED
