from langchain_ollama import ChatOllama
import os
from dotenv import load_dotenv

load_dotenv()

class LlamaService:
    def __init__(self):
        self.llm = ChatOllama(
            model="llama3.2",
            base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
        )

    async def call_llama(self, prompt: str) -> str:
        try:
            response = await self.llm.ainvoke(prompt)
            return response.content
        except Exception as e:
            raise Exception(f"Llama model call failed: {str(e)}")
