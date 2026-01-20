from pocket_ai.ai.nlu import nlu_engine

def test_nlu():
    cases = [
        ("how to make kit kat chocolate", "unknown"),
        ("I ate pizza", "log_meal"),
        ("log meal: burger", "log_meal"),
        ("create task to buy milk", "create_task")
    ]
    
    for text, expected in cases:
        result = nlu_engine.parse(text)
        print(f"Text: '{text}' -> Intent: {result['type']}")
        if result['type'] != expected:
            print(f"FAIL: Expected {expected}, got {result['type']}")
        else:
            print("PASS")

if __name__ == "__main__":
    test_nlu()
