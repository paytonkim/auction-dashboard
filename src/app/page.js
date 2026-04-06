'use client';

import { useState, useEffect } from 'react';
import { fetchAuctionStats, fetchLocalAuctionItems } from '@/lib/auctionApi';

// 꺾은선 그래프 컴포넌트
const LineChart = ({ data, color, title }) => {
  if (!data || data.length === 0) return <div className="stat-label">데이터가 없습니다.</div>;

  const max = Math.max(...data.map(d => d.count || 0), 1);
  const height = 180;
  const width = 400;
  const padding = 30;
  
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * (width - padding * 2) + padding;
    const y = height - ((d.count || 0) / max) * (height - padding * 2) - padding;
    return { x, y, count: d.count || 0, date: d.date };
  });

  const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="trend-section">
      <h3 className={`region-title ${title.toLowerCase()}`} style={{marginBottom: '1rem'}}>{title} 1년 추이</h3>
      <div style={{ position: 'relative', width: '100%', height: `${height}px` }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          <path 
            d={pathData} 
            fill="none" 
            stroke={color} 
            strokeWidth="3" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            className="chart-path"
            style={{ filter: `drop-shadow(0 0 8px ${color}55)` }}
          />
          {points.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="5" fill={color} className="chart-point" style={{ stroke: '#fff', strokeWidth: 1 }} />
              <text x={p.x} y={p.y - 12} textAnchor="middle" className="chart-label">{p.count}</text>
              <text x={p.x} y={height - 5} textAnchor="middle" style={{ fontSize: '10px', fill: 'var(--text-secondary)' }}>
                {p.date.split('-')[1]}월
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};

export default function Home() {
  const [data, setData] = useState({ daejeon: [], sejong: [], nation: [] });
  const [auctionItems, setAuctionItems] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [fetchingItems, setFetchingItems] = useState(false);

  useEffect(() => {
    async function loadStats() {
      const stats = await fetchAuctionStats();
      setData(stats);
      if (stats.nation && stats.nation.length > 0) {
        setSelectedMonth(stats.nation[stats.nation.length - 1].date);
      }
      setLoading(false);
    }
    loadStats();
  }, []);

  useEffect(() => {
    async function updateItems() {
      setFetchingItems(true);
      const items = await fetchLocalAuctionItems(startDate);
      setAuctionItems(items || []);
      setFetchingItems(false);
    }
    updateItems();
  }, [startDate]);

  if (loading) return <div className="container" style={{textAlign: 'center', padding: '10rem'}}>
    <div className="loading-spinner" style={{width: '3rem', height: '3rem'}}></div>
    <p style={{marginTop: '1rem'}}>데이터를 불러오는 중...</p>
  </div>;

  const findStat = (list, date) => (list || []).find(d => d.date === date) || { date, count: 0 };
  const availableMonths = (data.nation || []).map(d => d.date).sort((a, b) => b.localeCompare(a));

  return (
    <main className="container">
      <header className="header">
        <h1 className="title">충청권 경매 인사이트 대시보드</h1>
        <p className="subtitle">전국 및 대전/세종 집합건물 강제경매 실시간 트렌드 분석</p>
      </header>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.5rem', gap: '1rem', alignItems: 'center' }}>
        <span className="stat-label">통계 기준월 선택:</span>
        <select className="glass-select" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
          {availableMonths.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <div className="dashboard-grid">
        <div className="glass-card">
          <h2 className="region-title nation">전국 합계</h2>
          <div className="stat-value nation-val">{(findStat(data.nation, selectedMonth).count || 0).toLocaleString()}<span style={{fontSize:'1rem', marginLeft:'4px'}}>건</span></div>
          <p className="stat-label">강제경매 개시결정 ({selectedMonth})</p>
        </div>
        <div className="glass-card">
          <h2 className="region-title daejeon">대전광역시</h2>
          <div className="stat-value daejeon-val">{(findStat(data.daejeon, selectedMonth).count || 0).toLocaleString()}<span style={{fontSize:'1rem', marginLeft:'4px'}}>건</span></div>
          <p className="stat-label">강제경매 개시결정 ({selectedMonth})</p>
        </div>
        <div className="glass-card">
          <h2 className="region-title sejong">세종특별자치시</h2>
          <div className="stat-value sejong-val">{(findStat(data.sejong, selectedMonth).count || 0).toLocaleString()}<span style={{fontSize:'1rem', marginLeft:'4px'}}>건</span></div>
          <p className="stat-label">강제경매 개시결정 ({selectedMonth})</p>
        </div>

        <div className="glass-card full-width" style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3rem' }}>
          <LineChart data={data.nation} color="#f59e0b" title="전국" />
          <LineChart data={data.daejeon} color="#3b82f6" title="대전" />
          <LineChart data={data.sejong} color="#10b981" title="세종" />
        </div>

        <div className="glass-card table-section full-width">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div>
              <h2 className="region-title">최근 대전/세종 경매 진행 물건</h2>
              <p className="stat-label">시작 날짜로부터 2주간 예정된 기일 목록입니다.</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(255,255,255,0.05)', padding: '0.8rem 1.2rem', borderRadius: '15px', border: '1px solid var(--card-border)' }}>
              <span className="stat-label">기일 검색:</span>
              <input type="date" className="glass-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              {fetchingItems && <span className="loading-spinner"></span>}
            </div>
          </div>
          
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{width: '200px'}} className="cell-content">사건번호 / 관할법원</th>
                  <th style={{width: '100px'}}>
                    <div className="cell-split h-full">
                      <div className="split-top">물건번호</div>
                      <div className="split-bottom">용도</div>
                    </div>
                  </th>
                  <th className="cell-content">소재지 및 내역</th>
                  <th style={{width: '200px'}}>
                    <div className="cell-split h-full">
                      <div className="split-top text-xs">감정평가액 ▲</div>
                      <div className="split-bottom text-xs bg-sub">최저매각가격 ▲</div>
                    </div>
                  </th>
                  <th style={{width: '200px'}}>
                    <div className="cell-split h-full">
                      <div className="split-top text-xs">담당계 / 매각기일 ▲</div>
                      <div className="split-bottom text-xs bg-sub">진행상태 ▲</div>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {auctionItems.length > 0 ? auctionItems.map((item) => (
                  <tr key={item.id}>
                    <td className="cell-content">
                      <div className="text-xs text-secondary">{item.region === '대전' ? '대전지방법원' : '대전지방법원 세종시법원'}</div>
                      <div className="font-bold text-blue">{item.id}</div>
                    </td>
                    <td>
                      <div className="cell-split h-full">
                        <div className="split-top text-center">1</div>
                        <div className="split-bottom text-center text-sm">{item.type}</div>
                      </div>
                    </td>
                    <td className="cell-content">
                      <div className="text-blue font-bold text-sm" style={{marginBottom: '4px'}}>{item.address}</div>
                      <div className="text-xs text-secondary">[ 집합건물, 면적 정보 포함 ]</div>
                    </td>
                    <td>
                      <div className="cell-split h-full">
                        <div className="split-top text-right font-bold">{(item.appraisalPrice || 0).toLocaleString()}</div>
                        <div className="split-bottom text-right font-bold text-amber bg-sub">
                          {(item.minPrice || 0).toLocaleString()}
                          <span className="text-xs ml-1">({item.appraisalPrice ? Math.round((item.minPrice/item.appraisalPrice)*100) : 0}%)</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="cell-split h-full">
                        <div className="split-top text-sm">
                          <div className="font-bold text-blue">{item.courtDept || '경매1계'}</div>
                          <div className="text-xs">{item.date?.split(' ')[0]}</div>
                        </div>
                        <div className="split-bottom text-sm font-bold text-green bg-sub">
                          {item.status || '신건'}
                        </div>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '5rem', color: 'var(--text-secondary)' }}>
                      해당 기간 내에 진행 중인 물건이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
