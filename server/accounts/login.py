"""Log in with your username or your email, in any capitals (Phillip, Dec 9:
he typed his email on the login screen and was told the password was wrong)."""

from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

User = get_user_model()


class UsernameOrEmailTokenSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        typed = (attrs.get(self.username_field) or '').strip()
        password = attrs.get('password') or ''
        # Older sign-ups could make "phil" and "Phil" with the same email
        # (Phillip, Dec 10: email login refused, and "phil" opened the empty
        # account). Use the account whose password fits; if several fit, the
        # one in the most circles.
        candidates = list(User.objects.filter(username__iexact=typed))
        if '@' in typed:
            candidates += list(User.objects.filter(email__iexact=typed))
        fits = {u.id: u for u in candidates if u.check_password(password)}.values()
        best = sorted(fits, key=lambda u: (u.circle_memberships.count(), u.date_joined), reverse=True)
        match = best[0] if best else (candidates[0] if candidates else None)
        if match:
            attrs[self.username_field] = match.get_username()
        return super().validate(attrs)


class LoginView(TokenObtainPairView):
    serializer_class = UsernameOrEmailTokenSerializer
