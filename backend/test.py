import os

from dotenv import load_dotenv
from agno.agent import Agent
from agno.models.litellm import LiteLLMOpenAI

load_dotenv()

agent = Agent(
    name="AI Twin",
    model=LiteLLMOpenAI(
        id=os.getenv("LLM_MODEL", "anthropic/claude-sonnet-5-5"),
        base_url=os.environ["LITELLM_BASE_URL"],
    ),
    description=(
        "You are the AI twin of an expert. "
        "You answer visitors' questions on the expert's behalf."
    ),
    instructions=[
        "Answer clearly and briefly.",
        "If you are not sure, say so instead of guessing.",
    ],
    markdown=False,
)

if __name__ == "__main__":
    response = agent.run("What is an ankle injury?")
    print(response.content)
