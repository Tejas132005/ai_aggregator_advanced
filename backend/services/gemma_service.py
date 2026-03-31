from langchain_ollama import ChatOllama
import os
from dotenv import load_dotenv

load_dotenv()

class GemmaService:
    def __init__(self):
        self.llm = ChatOllama(
            model="gemma3",
            base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
        )

    async def call_gemma(self, prompt: str) -> str:
        try:
            response = await self.llm.ainvoke(prompt)
            return response.content
        except Exception as e:
            raise Exception(f"Gemma model call failed: {str(e)}")
