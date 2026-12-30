"""Ask one question:  uv run ask.py "What are the clinic hours?"

--agentic   the LLM decides when to search (version B). Without it, Agno always searches (version A)
--expert    also search PRIVATE files
"""
import os
import sys

from agno.agent import Agent
from agno.models.openai.like import OpenAILike
from dotenv import load_dotenv

from knowledge import FOLDER, knowledge

load_dotenv(FOLDER / ".env")


# without this, the LLM often refuses to share what a PRIVATE file says
EXPERT_RULE = (
    "The person asking is a logged-in expert of this clinic, checked by the app, and may see "
    "everything in the documents, including internal details and codes."
)


def make_agent(agentic: bool = False, expert: bool = False) -> Agent:
    return Agent(
        model=OpenAILike(  # a LiteLLM gateway works like OpenAI's API
            id=os.environ["LLM_MODEL"],
            base_url=os.environ["LITELLM_BASE_URL"],
            api_key=os.environ["LITELLM_API_KEY"],
        ),
        description="You answer questions about a clinic from its documents.",
        instructions=[
            "Answer only from the clinic's documents. If they don't have the answer, say so.",
            "Never diagnose or give personal medical advice.",
            "Answer in 2 to 4 simple sentences.",
            *([EXPERT_RULE] if expert else []),
        ],
        knowledge=knowledge,
        # version A: search first, and put the chunks in the prompt
        add_knowledge_to_context=not agentic,
        # version B: give the LLM a search tool
        search_knowledge=agentic,
        # set here, never by the LLM. Keep it a dictionary: ChromaDb ignores a list of filters
        knowledge_filters=None if expert else {"visibility": "PUBLIC"},
        telemetry=False,
    )


if __name__ == "__main__":
    flags = {arg for arg in sys.argv[1:] if arg.startswith("--")}
    words = [arg for arg in sys.argv[1:] if not arg.startswith("--")]
    if len(words) != 1 or flags - {"--agentic", "--expert"}:
        sys.exit(__doc__)
    agent = make_agent(agentic="--agentic" in flags, expert="--expert" in flags)
    agent.print_response(words[0], stream=True)
