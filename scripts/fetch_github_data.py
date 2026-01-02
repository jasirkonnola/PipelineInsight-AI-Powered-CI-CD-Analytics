import requests
import json
import os
from dotenv import load_dotenv

load_dotenv()

# Get project root (one folder above scripts/)
def fetch_github_data(owner, repo, output_dir="../data/raw"):
    url = f"https://api.github.com/repos/{owner}/{repo}/actions/runs"
    token = os.getenv("GITHUB_TOKEN")
    
    headers = {
        "Accept": "application/vnd.github.v3+json",
    }
    
    if token:
        headers["Authorization"] = f"token {token}"
        print("Using GitHub Token for authentication")
    else:
        print("Warning: No GITHUB_TOKEN found. Rate limits may apply.")
        
    try:
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        data = response.json()
        
        os.makedirs(output_dir, exist_ok=True)
        
        filename = f"{owner}_{repo}_actions.json"
        file_path = os.path.join(output_dir, filename)
        
        with open(file_path, "w") as f:
            json.dump(data, f, indent=4)
            
        print(f"Raw GitHub data saved at: {file_path}")
        return file_path
    except Exception as e:
        print(f"Error fetching data: {e}")
        return None

if __name__ == "__main__":
    fetch_github_data("django", "django")
