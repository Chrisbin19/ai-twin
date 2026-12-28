"""Create an admin, or make an existing user one:  python -m scripts.make_admin someone@example.com

If the email has no account yet, it asks for a username and password.
"""
import sys
from getpass import getpass

from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.api.auth import SignupIn
from app.core.database import engine
from app.core.expert_chats import NoExpert
from app.core.security import hash_password
from app.core.users import make_admin


def create_admin(username: str, email: str, password: str) -> None:
    """Create a new admin. The same rules apply as when signing up."""
    data = SignupIn(username=username, email=email, password=password)
    query = text("""
        INSERT INTO users (username, email, password_hash, role)
        VALUES (:username, :email, :password_hash, 'admin')
    """)
    with engine.begin() as connection:
        connection.execute(
            query,
            {
                "username": data.username.lower(),
                "email": data.email.lower(),
                "password_hash": hash_password(data.password),
            },
        )


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python -m scripts.make_admin someone@example.com")

    email = sys.argv[1]
    try:
        found = make_admin(email)
    except NoExpert:
        sys.exit("No other expert can take over their open chats. Make someone else an expert first.")

    if not found:
        print(f"No account uses {email} yet, so this creates one.")
        username = input("Username: ")
        password = getpass("Password: ")
        if getpass("Password again: ") != password:
            sys.exit("The passwords don't match")
        try:
            create_admin(username, email, password)
        except ValidationError as error:
            # not str(error), which would print the password
            sys.exit("\n".join(f"{e['loc'][0]}: {e['msg']}" for e in error.errors()))
        except IntegrityError:
            sys.exit("This username is already taken")
    print(f"{email} is now an admin")
