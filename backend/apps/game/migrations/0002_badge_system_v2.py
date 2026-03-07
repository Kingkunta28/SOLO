from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


def seed_badges_and_map_user_badges(apps, schema_editor):
    Badge = apps.get_model("game", "Badge")
    UserBadge = apps.get_model("game", "UserBadge")

    badges = [
        {
            "name": "Rising Hunter",
            "description": "Reach level 5.",
            "icon": "sword",
            "category": "level",
            "requirement_type": "level",
            "requirement_value": 5,
        },
        {
            "name": "Awakened",
            "description": "Reach level 10.",
            "icon": "sparkles",
            "category": "level",
            "requirement_type": "level",
            "requirement_value": 10,
        },
        {
            "name": "Disciplined Warrior",
            "description": "Reach level 25.",
            "icon": "shield",
            "category": "level",
            "requirement_type": "level",
            "requirement_value": 25,
        },
        {
            "name": "Self Mastered",
            "description": "Reach level 50.",
            "icon": "crown",
            "category": "level",
            "requirement_type": "level",
            "requirement_value": 50,
        },
        {
            "name": "Impulse Control I",
            "description": "Maintain a 3-day retention streak.",
            "icon": "flame",
            "category": "streak",
            "requirement_type": "streak",
            "requirement_value": 3,
        },
        {
            "name": "Impulse Control II",
            "description": "Maintain a 7-day retention streak.",
            "icon": "zap",
            "category": "streak",
            "requirement_type": "streak",
            "requirement_value": 7,
        },
        {
            "name": "Unbreakable Mind",
            "description": "Maintain a 30-day retention streak.",
            "icon": "brain",
            "category": "streak",
            "requirement_type": "streak",
            "requirement_value": 30,
        },
        {
            "name": "Task Slayer",
            "description": "Complete 10 quests.",
            "icon": "check-circle",
            "category": "quests",
            "requirement_type": "quests",
            "requirement_value": 10,
        },
        {
            "name": "Mission Elite",
            "description": "Complete 50 quests.",
            "icon": "target",
            "category": "quests",
            "requirement_type": "quests",
            "requirement_value": 50,
        },
        {
            "name": "Relentless Operator",
            "description": "Complete 100 quests.",
            "icon": "rocket",
            "category": "quests",
            "requirement_type": "quests",
            "requirement_value": 100,
        },
        {
            "name": "Body Awakening",
            "description": "Complete 10 workouts.",
            "icon": "dumbbell",
            "category": "workouts",
            "requirement_type": "workouts",
            "requirement_value": 10,
        },
        {
            "name": "Iron Discipline",
            "description": "Complete 50 workouts.",
            "icon": "anvil",
            "category": "workouts",
            "requirement_type": "workouts",
            "requirement_value": 50,
        },
        {
            "name": "Physical Beast",
            "description": "Complete 100 workouts.",
            "icon": "activity",
            "category": "workouts",
            "requirement_type": "workouts",
            "requirement_value": 100,
        },
        {
            "name": "Weekly Conqueror",
            "description": "Complete the weekly boss goal.",
            "icon": "trophy",
            "category": "weekly_boss",
            "requirement_type": "weekly_boss",
            "requirement_value": 15,
        },
    ]
    for row in badges:
        Badge.objects.update_or_create(name=row["name"], defaults=row)

    badge_by_name = {badge.name: badge for badge in Badge.objects.all()}
    legacy_map = {
        "First Level Up": "Rising Hunter",
        "Level 10": "Awakened",
        "Level 25": "Disciplined Warrior",
        "Level 50": "Self Mastered",
        "7 Day Retention": "Impulse Control II",
        "30 Day Retention": "Unbreakable Mind",
        "10 Quests Completed": "Task Slayer",
        "Weekly Conqueror": "Weekly Conqueror",
        "Home Warrior": "Body Awakening",
    }

    for user_badge in UserBadge.objects.all():
        mapped_name = legacy_map.get(user_badge.name, user_badge.name)
        badge = badge_by_name.get(mapped_name)
        if badge:
            user_badge.badge_id = badge.id
            user_badge.save(update_fields=["badge"])


class Migration(migrations.Migration):

    dependencies = [
        ("game", "0001_initial"),
    ]

    operations = [
        migrations.RenameModel(
            old_name="Badge",
            new_name="UserBadge",
        ),
        migrations.CreateModel(
            name="Badge",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120, unique=True)),
                ("description", models.TextField()),
                ("icon", models.CharField(max_length=64)),
                ("category", models.CharField(choices=[("level", "Level"), ("streak", "Streak"), ("quests", "Quests"), ("workouts", "Workouts"), ("weekly_boss", "Weekly Boss")], max_length=32)),
                ("requirement_type", models.CharField(choices=[("level", "Level"), ("streak", "Streak"), ("quests", "Quests"), ("workouts", "Workouts"), ("weekly_boss", "Weekly Boss")], max_length=32)),
                ("requirement_value", models.PositiveIntegerField(default=1)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ("requirement_value", "name"),
            },
        ),
        migrations.AddField(
            model_name="userbadge",
            name="badge",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="user_badges", to="game.badge"),
        ),
        migrations.AlterField(
            model_name="userbadge",
            name="unlocked_at",
            field=models.DateTimeField(auto_now_add=True),
        ),
        migrations.RunPython(seed_badges_and_map_user_badges, migrations.RunPython.noop),
        migrations.AlterUniqueTogether(
            name="userbadge",
            unique_together=set(),
        ),
        migrations.RemoveField(
            model_name="userbadge",
            name="name",
        ),
        migrations.AlterField(
            model_name="userbadge",
            name="badge",
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="user_badges", to="game.badge"),
        ),
        migrations.AlterField(
            model_name="userbadge",
            name="user",
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="user_badges", to=settings.AUTH_USER_MODEL),
        ),
        migrations.AlterUniqueTogether(
            name="userbadge",
            unique_together={("user", "badge")},
        ),
        migrations.AlterModelOptions(
            name="userbadge",
            options={"ordering": ("-unlocked_at",)},
        ),
    ]
