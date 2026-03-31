from langchain_groq import ChatGroq
import os
from dotenv import load_dotenv

load_dotenv()

class GroqService:
    def __init__(self):
        self.llm = ChatGroq(
            model="openai/gpt-oss-120b", # Groq model id, usually people use 3.3 70b
            api_key=os.getenv("GROQ_API_KEY")
        )

    async def call_groq(self, prompt: str) -> str:
        try:
            response = await self.llm.ainvoke(prompt)
            return response.content
        except Exception as e:
            raise Exception(f"Groq model call failed: {str(e)}")
