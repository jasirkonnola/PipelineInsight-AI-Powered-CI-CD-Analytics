document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/api/pipelines');
        let allData = await response.json();

        if (allData.error) {
            console.error('Error:', allData.error);
            return;
        }

        // Initialize Charts (empty)
        const statusChart = initStatusChart();
        const timeChart = initTimeChart();
        const volumeChart = initVolumeChart();

        // Initial Render (All Time)
        updateDashboard(allData, 'all', statusChart, timeChart, volumeChart);

        // Event Listeners
        document.getElementById('range-select').addEventListener('change', (e) => {
            updateDashboard(allData, e.target.value, statusChart, timeChart, volumeChart);
        });

    } catch (err) {
        console.error('Failed to load dashboard:', err);
    }
});

function updateDashboard(data, range, statusChart, timeChart, volumeChart) {
    // 1. Filter Data
    const filteredData = filterDataByRange(data, range);

    // 2. Stats
    const total = filteredData.length;
    const successCount = filteredData.filter(d => d.pipeline_status === 'success').length;
    const failureCount = filteredData.filter(d => d.pipeline_status === 'failure').length;
    const skippedCount = filteredData.filter(d => d.pipeline_status === 'skipped').length;
    const avgTime = filteredData.reduce((acc, curr) => acc + curr.build_time_seconds, 0) / (total || 1);

    animateValue(document.getElementById('total-pipelines'), parseInt(document.getElementById('total-pipelines').textContent) || 0, total, 500);
    document.getElementById('success-rate').textContent = `${Math.round((successCount / (total || 1)) * 100)}%`;
    document.getElementById('avg-time').textContent = `${Math.round(avgTime)}s`;

    // 3. Update Status Chart
    statusChart.data.datasets[0].data = [successCount, failureCount, skippedCount];
    statusChart.update();

    // 4. Update Time Chart
    timeChart.data.labels = filteredData.map(d => `#${d.pipeline_id}`).slice(0, 30);
    timeChart.data.datasets[0].data = filteredData.map(d => d.build_time_seconds).slice(0, 30);
    timeChart.update();

    // 5. Update Volume Chart
    const volumeData = getVolumeData(filteredData);
    volumeChart.data.labels = Object.keys(volumeData);
    volumeChart.data.datasets[0].data = Object.values(volumeData);
    volumeChart.update();

    // 6. Update Table
    renderTable(filteredData);
}

function filterDataByRange(data, range) {
    if (range === 'all') return data;

    const now = new Date();
    const days = parseInt(range);
    const cutoff = new Date(now.setDate(now.getDate() - days));

    return data.filter(d => {
        // created_at comes from Python datetime as string
        return new Date(d.created_at) >= cutoff;
    });
}

function getVolumeData(data) {
    const counts = {};
    data.forEach(d => {
        const date = new Date(d.created_at).toLocaleDateString();
        counts[date] = (counts[date] || 0) + 1;
    });
    // Sort by date (simple string sort might fail for some locales, but usually okay for keys if ISO, here we rely on insert order for simplicity or need better sort)
    // Better:
    return Object.fromEntries(Object.entries(counts).sort((a, b) => new Date(a[0]) - new Date(b[0])));
}

function renderTable(data) {
    const tbody = document.querySelector('#runs-table tbody');
    tbody.innerHTML = '';

    // Show top 20
    data.slice(0, 20).forEach((run, index) => {
        const tr = document.createElement('tr');
        tr.style.animationDelay = `${index * 30}ms`;
        const date = new Date(run.created_at).toLocaleString();
        tr.innerHTML = `
            <td><span class="font-mono text-sm">${run.pipeline_id}</span></td>
            <td><div class="workflow-name">${run.workflow_name}</div></td>
            <td><span class="status-badge status-${run.pipeline_status}">${run.pipeline_status}</span></td>
            <td class="font-mono">${run.build_time_seconds}s</td>
            <td class="font-mono text-sm text-secondary">${date}</td>
            <td><span class="branch-tag">${run.branch}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// --- Chart Initialization Helpers ---

function initStatusChart() {
    const ctx = document.getElementById('statusChart').getContext('2d');
    return new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Success', 'Failure', 'Skipped'],
            datasets: [{
                data: [0, 0, 0], // Init empty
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
                legend: { position: 'right', labels: { color: '#94a3b8' } },
                title: { display: false }
            }
        }
    });
}

function initTimeChart() {
    const ctx = document.getElementById('timeChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.5)');
    gradient.addColorStop(1, 'rgba(59, 130, 246, 0.0)');

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Duration (s)',
                data: [],
                borderColor: '#3b82f6',
                backgroundColor: gradient,
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { intersect: false, mode: 'index' },
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: '#334155', borderDash: [4, 4] }, ticks: { color: '#64748b' } },
                x: { display: false }
            }
        }
    });
}

function initVolumeChart() {
    const ctx = document.getElementById('volumeChart').getContext('2d');
    return new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Runs',
                data: [],
                backgroundColor: '#8B5CF6',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { display: false }, ticks: { display: false } },
                x: { grid: { display: false }, ticks: { color: '#64748b', maxTicksLimit: 5 } }
            }
        }
    });
}

// Helper: Animate numbers
function animateValue(obj, start, end, duration) {
    if (start === end) return;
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
