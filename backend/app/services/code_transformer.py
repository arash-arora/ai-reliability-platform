import os
from openai import OpenAI

class CodeTransformerService:
    def __init__(self):
        # In a real setup, we'd use the AI Service or Env Var
        self.api_key = os.getenv("OPENAI_API_KEY")
        self.client = OpenAI(api_key=self.api_key) if self.api_key else None

    async def transform(self, code: str, features: str) -> str:
        if not self.client:
            return "# Error: OPENAI_API_KEY not set. Cannot transform code.\n" + code

        prompt = f"""
You are an expert AI Engineer and Python Developer.
Your task is to "Platformize" the following Python agent code.
This means injecting the necessary instrumentation to make it compatible with the AI Insights Tower platform.

Features requested: {features}

Specific Instructions:
1. **OpenTelemetry**: Import `opentelemetry` and add `@trace` decorators to the main agent functions.
2. **Memory**: If the code looks like it needs memory, add the `mem0` client initialization and `add_memory`/`search_memory` calls.
3. **Governance**: Add a check using a mock `check_safety(input)` function before processing prompts.
4. **General**: Keep the original logic intact. Just wrap/decorate/inject. Add comments explaining what you added.

Input Code:
```python
{code}
```

Return ONLY the python code. No markdown formatting around it (or minimal).
"""
        
        try:
            response = self.client.chat.completions.create(
                model="gpt-4o", # or gpt-3.5-turbo
                messages=[
                    {"role": "system", "content": "You are a helpful coding assistant specialized in Instrumentation."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.0
            )
            
            transformed_code = response.choices[0].message.content
            # Strip markdown if present
            if transformed_code.startswith("```python"):
                transformed_code = transformed_code.replace("```python", "").replace("```", "")
            
            return transformed_code.strip()
        except Exception as e:
            return f"# Error during transformation: {str(e)}\n" + code
