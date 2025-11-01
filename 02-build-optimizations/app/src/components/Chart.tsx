// src/components/Chart.tsx
import React from 'react';
import ReactECharts from 'echarts-for-react';
import './Chart.css';

const Chart: React.FC = () => {
  const options = {
    grid: { top: 8, right: 8, bottom: 24, left: 36 },
    xAxis: {
      type: 'category',
      data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    },
    yAxis: {
      type: 'value',
    },
    series: [
      {
        data: [820, 932, 901, 934, 1290, 1330, 1320],
        type: 'bar',
        smooth: true,
      },
    ],
    tooltip: {
      trigger: 'axis',
    },
  };

  return (
    <section className="chart-container">
        <h2>Project Contribution Stats</h2>
        <ReactECharts option={options} style={{ height: 400 }} />
    </section>
  );
};

export default Chart;
