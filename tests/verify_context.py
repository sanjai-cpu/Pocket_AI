import asyncio
from pocket_ai.ai.orchestrator import orchestrator
from pocket_ai.ai.context_manager import context_manager

async def test_context():
    # 1. Add a dummy turn to history
    context_manager.add_turn("how to boil milk", "Heat milk in pan.", {"type": "unknown"})
    
    # 2. Simulate "Expand Answer"
    # We can't easily mock the LLM call here without patching, but we can check if _llm_fallback runs without error
    # and if we can inspect the logs or just ensure it doesn't crash.
    
    print("Testing expand answer...")
    try:
        # This will call the actual LLM (or mock if configured), but mainly we want to see if the code path works
        result = await orchestrator.process_text_command("Please expand on the last answer.")
        print("Result:", result)
        print("PASS: Command processed")
    except Exception as e:
        print(f"FAIL: {e}")
        raise e

if __name__ == "__main__":
    asyncio.run(test_context())
