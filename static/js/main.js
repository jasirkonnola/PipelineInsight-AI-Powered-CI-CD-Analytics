document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/api/pipelines');
        const data = await response.json();

        if (data.error) {
            console.error('Error:', data.error);
            return;
        }

        // Process Data
        const total = data.length;
        const successCount = data.filter(d => d.pipeline_status === 'success').length;
        const failureCount = data.filter(d => d.pipeline_status === 'failure').length;
        const skippedCount = data.filter(d => d.pipeline_status === 'skipped').length;

        const avgTime = data.reduce((acc, curr) => acc + curr.build_time_seconds, 0) / (total || 1);

        // Update Stats with animation
        animateValue(document.getElementById('total-pipelines'), 0, total, 1000);
        document.getElementById('success-rate').textContent = `${Math.round((successCount / (total || 1)) * 100)}%`;
        document.getElementById('avg-time').textContent = `${Math.round(avgTime)}s`;

        // Update Table
        const tbody = document.querySelector('#runs-table tbody');
        data.slice(0, 10).forEach((run, index) => {
            const tr = document.createElement('tr');
            tr.style.animationDelay = `${index * 50}ms`; // Staggered fade in
            tr.innerHTML = `
                <td><span class="font-mono text-sm">${run.pipeline_id}</span></td>
                <td><div class="workflow-name">${run.workflow_name}</div></td>
                <td><span class="status-badge status-${run.pipeline_status}">${run.pipeline_status}</span></td>
                <td class="font-mono">${run.build_time_seconds}s</td>
                <td><span class="branch-tag">${run.branch}</span></td>
            `;
            tbody.appendChild(tr);
        });

        // Status Chart
        const statusCtx = document.getElementById('statusChart').getContext('2d');
        new Chart(statusCtx, {
            type: 'doughnut',
            data: {
                labels: ['Success', 'Failure', 'Skipped'],
                datasets: [{
                    data: [successCount, failureCount, skippedCount],
                    backgroundColor: ['#10b981', '#ef4444', '#64748b'],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '75%',
                plugins: {
                    legend: { 
                        position: 'bottom', 
                        labels: { 
                            color: '#94a3b8',
                            font: { family: "'Inter', sans-serif", size: 12 },
                            padding: 20,
                            usePointStyle: true
                        } 
                    },
                    title: { display: false }
                }
            }
        });

        // Time Chart
        const timeCtx = document.getElementById('timeChart').getContext('2d');
        const gradient = timeCtx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.5)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0.0)');

        new Chart(timeCtx, {
            type: 'line',
            data: {
                labels: data.map(d => `#${d.pipeline_id}`).slice(0, 15),
                datasets: [{
                    label: 'Build Duration',
                    data: data.map(d => d.build_time_seconds).slice(0, 15),
                    borderColor: '#3b82f6',
                    backgroundColor: gradient,
                    borderWidth: 3,
                    pointBackgroundColor: '#1e293b',
                    pointBorderColor: '#3b82f6',
                    pointBorderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#0f172a',
                        titleColor: '#f8fafc',
                        bodyColor: '#cbd5e1',
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: false
                    }
                },
                scales: {
                    y: { 
                        ticks: { color: '#64748b', font: { size: 11 } }, 
                        grid: { color: '#334155', tickLength: 0, borderDash: [4, 4] },
                        border: { display: false }
                    },
                    x: { 
                        ticks: { display: false }, 
                        grid: { display: false },
                        border: { display: false }
                    }
                }
            }
        });

    } catch (err) {
        console.error('Failed to load dashboard:', err);
    }
});

// Helper: Animate numbers
function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// Global fetchRepo function for the button
async function fetchRepo() {
    const provider = document.getElementById('provider').value;
    const owner = document.getElementById('owner').value;
    const repo = document.getElementById('repo').value;
    const btn = document.getElementById('analyze-btn');

    if (!owner || !repo) {
        // You could use a nicer toast here
        alert('Please enter both Owner and Repo');
        return;
    }

    const originalText = btn.innerHTML;
    btn.innerHTML = '<span class="loading-spinner"></span> Analyzing...';
    btn.disabled = true;

    try {
        const response = await fetch('/api/fetch-repo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider, owner, repo })
        });

        const result = await response.json();

        if (result.error) {
            alert('Error: ' + result.error);
        } else {
            // Smooth reload
             window.location.reload();
        }
    } catch (err) {
        alert('Request failed: ' + err);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}
