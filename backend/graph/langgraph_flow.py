from typing import TypedDict, List, Dict, Optional
import asyncio
from langgraph.graph import StateGraph, END
from services.llama_service import LlamaService
from services.gemma_service import GemmaService
from services.groq_service import GroqService

# State definition
class AgentState(TypedDict):
    prompt: str
    models: List[str]
    responses: Dict[str, str]
    errors: Dict[str, Optional[str]]

# Services initialization
llama_service = LlamaService()
gemma_service = GemmaService()
groq_service = GroqService()

from utils.logger import logger

async def call_models_node(state: AgentState):
    """
    Parallelly calls the models specified in the state.
    Each call is isolated; errors are captured per model.
    """
    prompt = state["prompt"]
    requested_models = state["models"]
    
    model_handlers = {
        "llama": llama_service.call_llama,
        "gemma": gemma_service.call_gemma,
        "groq": groq_service.call_groq
    }

    # Prepare only requested tasks
    tasks = []
    active_keys = []
    for m in requested_models:
        if m in model_handlers:
            active_keys.append(m)
            tasks.append(model_handlers[m](prompt))

    logger.info(f"LangGraph: Triggering parallel calls for: {active_keys}")

    # Async concurrent execution
    results = await asyncio.gather(*tasks, return_exceptions=True)

    # State update
    responses = state.get("responses", {}).copy()
    errors = state.get("errors", {}).copy()

    for idx, model_key in enumerate(active_keys):
        result = results[idx]
        if isinstance(result, Exception):
            logger.error(f"LangGraph: Model {model_key} FAILED. Error: {str(result)}")
            responses[model_key] = "Error: Model call failed."
            errors[model_key] = str(result)
        else:
            logger.info(f"LangGraph: Model {model_key} SUCCESS. Response preview: {str(result)[:50]}...")
            responses[model_key] = result
            errors[model_key] = None

    return {
        "responses": responses,
        "errors": errors
    }


def create_multi_model_graph():
    workflow = StateGraph(AgentState)
    
    # Simple nodes: just one heavy parallel orchestrator node as requested
    workflow.add_node("aggregator", call_models_node)
    
    # Path configuration
    workflow.set_entry_point("aggregator")
    workflow.add_edge("aggregator", END)
    
    return workflow.compile()

# Singleton graph instance
multi_model_app = create_multi_model_graph()
