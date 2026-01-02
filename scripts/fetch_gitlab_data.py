import requests
import json
import os
import urllib.parse
from dotenv import load_dotenv

load_dotenv()

def fetch_gitlab_data(owner, repo, output_dir="../data/raw"):
    # GitLab uses URL-encoded path as ID
    project_path = f"{owner}/{repo}"
    encoded_path = urllib.parse.quote(project_path, safe='')
    
    url = f"https://gitlab.com/api/v4/projects/{encoded_path}/pipelines"
    token = os.getenv("GITLAB_TOKEN")
    
    headers = {}
    
    if token:
        headers["PRIVATE-TOKEN"] = token
        print("Using GitLab Token for authentication")
    
    try:
        print(f"Fetching GitLab data for: {project_path}")
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        data = response.json()
        
        os.makedirs(output_dir, exist_ok=True)
        
        # Save with a specific prefix so we can identify it later if needed, 
        # though we will pass the file path directly.
        filename = f"gitlab_{owner}_{repo}_pipelines.json"
        file_path = os.path.join(output_dir, filename)
        
        with open(file_path, "w") as f:
            json.dump(data, f, indent=4)
            
        print(f"Raw GitLab data saved at: {file_path}")
        return file_path
    
    except Exception as e:
        print(f"Error fetching GitLab data: {e}")
        return None

if __name__ == "__main__":
    # Test with a known public repo
    fetch_gitlab_data("gitlab-org", "gitlab-foss")
