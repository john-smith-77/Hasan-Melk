from django.db import migrations

OLD_FA = "حسن ملک"
NEW_FA = "ایران ملک"
OLD_EN = "Hasan Malek"
NEW_EN = "Iran Malek"


def _replace(value):
    if not isinstance(value, str):
        return value
    return value.replace(OLD_FA, NEW_FA).replace(OLD_EN, NEW_EN)


def rebrand(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    Agency = apps.get_model("agencies", "Agency")
    Listing = apps.get_model("listings", "Listing")

    for user in User.objects.all().iterator():
        full_name = _replace(user.full_name)
        if full_name != user.full_name:
            user.full_name = full_name
            user.save(update_fields=["full_name"])

    for agency in Agency.objects.all().iterator():
        changed = []
        for field in ("name", "bio", "address", "services"):
            value = _replace(getattr(agency, field))
            if value != getattr(agency, field):
                setattr(agency, field, value)
                changed.append(field)
        if changed:
            agency.save(update_fields=changed)

    for listing in Listing.objects.all().iterator():
        description = _replace(listing.description)
        if description != listing.description:
            listing.description = description
            listing.save(update_fields=["description"])


def unrebrand(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    Agency = apps.get_model("agencies", "Agency")
    Listing = apps.get_model("listings", "Listing")

    def revert(value):
        if not isinstance(value, str):
            return value
        return value.replace(NEW_FA, OLD_FA).replace(NEW_EN, OLD_EN)

    for user in User.objects.all().iterator():
        full_name = revert(user.full_name)
        if full_name != user.full_name:
            user.full_name = full_name
            user.save(update_fields=["full_name"])

    for agency in Agency.objects.all().iterator():
        changed = []
        for field in ("name", "bio", "address", "services"):
            value = revert(getattr(agency, field))
            if value != getattr(agency, field):
                setattr(agency, field, value)
                changed.append(field)
        if changed:
            agency.save(update_fields=changed)

    for listing in Listing.objects.all().iterator():
        description = revert(listing.description)
        if description != listing.description:
            listing.description = description
            listing.save(update_fields=["description"])


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0001_initial"),
        ("agencies", "0002_agency_is_own_branch_agency_latitude_and_more"),
        ("listings", "0002_listing_investment_growth_potential_and_more"),
    ]

    operations = [
        migrations.RunPython(rebrand, unrebrand),
    ]
