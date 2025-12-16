    def log_evaluation(self, evaluation_data):
        """
        Log an evaluation result to the platform.
        evaluation_data should contain: run_id, agent, dataset, metrics, timestamp (optional)
        """
        url = f"{self.base_url}/evaluations/log"
        try:
            response = requests.post(url, json=evaluation_data, timeout=5)
            response.raise_for_status()
            print(f"[Evaluation] Logged: run_id={evaluation_data.get('run_id')}")
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"[Evaluation] Failed to log: {e}")
            return None
