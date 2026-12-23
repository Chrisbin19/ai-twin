"""Make a user an expert:  python make_expert.py someone@example.com"""
import sys

from sqlalchemy import text

from database import engine


def make_expert(email: str) -> bool:
    """Set role to 'expert'. Return True if a user was found."""
    query = text("""
        UPDATE users
        SET role = 'expert', updated_at = CURRENT_TIMESTAMP
        WHERE email = :email
    """)
    with engine.begin() as connection:
        result = connection.execute(query, {"email": email.strip().lower()})
    return result.rowcount > 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python make_expert.py someone@example.com")

    email = sys.argv[1]
    if make_expert(email):
        print(f"{email} is now an expert")
    else:
        sys.exit(f"No user found with email {email}")
