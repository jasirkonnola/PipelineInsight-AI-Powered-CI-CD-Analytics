import json
import pandas as pd
from datetime import datetime
import os

def extract_features(raw_file, output_file, provider="github"):
    if not os.path.exists(raw_file):
        print(f"File not found: {raw_file}")
        return False

    with open(raw_file, "r") as f:
        data = json.load(f)

    # Normalize input into a list of run objects
    if isinstance(data, dict) and "workflow_runs" in data:
        workflow_runs = data["workflow_runs"]
    elif isinstance(data, list):
        workflow_runs = data
    else:
        print("Unexpected JSON format")
        return False

    print(f"Total runs in raw file: {len(workflow_runs)}")

    rows = []
    
    # Counters
    skipped_status = 0
    skipped_conclusion = 0
    skipped_other = 0

    for run in workflow_runs:
        processed_run = {}

        if provider == "github":
            # GITHUB MAPPING
            status = run.get("status")
            conclusion = run.get("conclusion")
            
            if status != "completed":
                skipped_status += 1
                continue
            if conclusion is None:
                skipped_conclusion += 1
                continue
                
            start_str = run.get("run_started_at")
            end_str = run.get("updated_at")
            branch = run.get("head_branch")
            sha = run.get("head_sha")
            pipeline_id = run.get("id")
            name = run.get("name")
            
        elif provider == "gitlab":
            # GITLAB MAPPING
            # GitLab statuses: success, failed, canceled, skipped, running
            status = run.get("status")
            
            if status not in ["success", "failed", "canceled", "skipped"]:
                # Filter out running/pending
                skipped_status += 1
                continue
                
            conclusion = status # content mapping
            
            start_str = run.get("created_at")
            end_str = run.get("updated_at")
            branch = run.get("ref")
            sha = run.get("sha")
            pipeline_id = run.get("id")
            name = f"Pipeline {pipeline_id}" # GitLab pipelines don't always have a name like GitHub workflows
            
        else:
            print(f"Unknown provider: {provider}")
            return False

        # Common Processing
        if not start_str or not end_str:
            skipped_other += 1
            continue

        try:
            # Handle timestamps (GitLab includes Z, GitHub includes Z)
            # Both are ISO 8601 usually
            start = datetime.fromisoformat(start_str.replace("Z", "+00:00"))
            end = datetime.fromisoformat(end_str.replace("Z", "+00:00"))
            build_time = (end - start).total_seconds()
        except ValueError:
            skipped_other += 1
            continue

        rows.append({
            "pipeline_id": pipeline_id,
            "workflow_name": name,
            "branch": branch,
            "commit_sha": sha,
            "build_time_seconds": abs(build_time), # Ensure positive
            "pipeline_status": conclusion,
            "created_at": start, # Maintain datetime object for potential pandas processing or string format
        })

    print(f"Total runs processed: {len(workflow_runs)}")
    print(f"Skipped (status/active): {skipped_status}")
    print(f"Skipped (conclusion/other): {skipped_conclusion}")
    print(f"Skipped (timestamps): {skipped_other}")
    print(f"Rows to be written: {len(rows)}")

    os.makedirs(os.path.dirname(output_file), exist_ok=True)
    df = pd.DataFrame(rows)
    abs_path = os.path.abspath(output_file)
    print(f"Saving to ABSOLUTE PATH: {abs_path}")
    df.to_csv(output_file, index=False)
    print(f"Processed file created: {output_file}")
    return True

if __name__ == "__main__":
    # Absolute project-root paths
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))  # scripts folder
    PROJECT_ROOT = os.path.dirname(BASE_DIR)

    RAW_FILE = os.path.join(PROJECT_ROOT, "data", "raw", "facebook_react_actions.json")
    OUTPUT_FILE = os.path.join(PROJECT_ROOT, "data", "processed", "ci_cd_pipeline_basic.csv")
    
    extract_features(RAW_FILE, OUTPUT_FILE)
