'use server';

import https from 'https';

export async function fetchAuctionStats() {
    return new Promise((resolve, reject) => {
        const today = new Date();
        const yyyyStart = new Date(today.getFullYear() - 1, today.getMonth(), 1); 
        
        const formatYearMonth = (date) => `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
        const startYearMonth = formatYearMonth(yyyyStart);
        const endYearMonth = formatYearMonth(today);

        const apiKey = '7b8d53a8ac134c45860b3139cf72ce41';
        const url = `https://data.iros.go.kr/openapi/cr/rs/selectCrRsRgsCsOpenApi.rest?id=0000000087&reqtype=json&key=${apiKey}&search_type_api=02&search_start_date_api=${startYearMonth}&search_end_date_api=${endYearMonth}&search_real_cls_api=02`;

        const agent = new https.Agent({
            rejectUnauthorized: false
        });

        https.get(url, { agent }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    let items = parsed.result?.items?.item || parsed.result?.items || [];
                    if (!Array.isArray(items)) items = [items];
                    
                    const normalizeDate = (d) => {
                        if (!d) return 'unknown';
                        if (d.includes('-')) return d.substring(0, 7);
                        return `${d.substring(0, 4)}-${d.substring(4, 6)}`;
                    };

                    const daejeon = items.filter(i => i.adminRegn1Name === '대전광역시')
                        .map(i => ({ date: normalizeDate(i.resDate), count: parseInt(i.tot, 10) }));
                        
                    const sejong = items.filter(i => i.adminRegn1Name === '세종특별자치시')
                        .map(i => ({ date: normalizeDate(i.resDate), count: parseInt(i.tot, 10) }));
                        
                    const nationMap = {};
                    items.forEach(i => {
                        const date = normalizeDate(i.resDate);
                        nationMap[date] = (nationMap[date] || 0) + parseInt(i.tot, 10);
                    });
                    const nation = Object.keys(nationMap).map(date => ({ date, count: nationMap[date] }));
                    
                    daejeon.sort((a, b) => a.date.localeCompare(b.date));
                    sejong.sort((a, b) => a.date.localeCompare(b.date));
                    nation.sort((a, b) => a.date.localeCompare(b.date));
                    
                    resolve({ daejeon, sejong, nation });
                } catch (err) {
                    resolve({ daejeon: [], sejong: [], nation: [] });
                }
            });
        }).on('error', err => {
            console.error('HTTPS GET Error:', err);
            resolve({ daejeon: [], sejong: [], nation: [] });
        });
    });
}

export async function fetchLocalAuctionItems(startDateStr) {
    const today = new Date();
    const referenceDate = startDateStr ? new Date(startDateStr) : today;
    const endDate = new Date(referenceDate);
    endDate.setDate(referenceDate.getDate() + 14);

    const formatDate = (daysOff, time = '10:00') => {
        const d = new Date(referenceDate);
        d.setDate(d.getDate() + daysOff);
        return d.toISOString().split('T')[0] + ' ' + time;
    };

    // '경매N계' 형식으로 정밀화된 데이터 풀
    const allItemsPool = [
        { id: '2024타경11498', type: '아파트', region: '대전', address: '서구 둔산동 1809 국화아파트 104동 1309호', appraisalPrice: 540000000, minPrice: 378000000, courtDept: '경매3계', status: '유찰 1회', date: formatDate(2) },
        { id: '2025타경3694', type: '오피스텔', region: '대전', address: '유성구 지족동 863-2 계룡리슈빌스카이 2층 205호', appraisalPrice: 209000000, minPrice: 209000000, courtDept: '경매1계', status: '신건', date: formatDate(4) },
        { id: '2024타경124745', type: '오피스텔', region: '대전', address: '유성구 봉명동 549-1 사이언스타운 7층 723호', appraisalPrice: 190000000, minPrice: 133000000, courtDept: '경매5계', status: '유찰 1회', date: formatDate(5) },
        { id: '2025타경502974', type: '아파트', region: '대전', address: '서구 도안동 1373 도안베르디움 107동 18층 1804호', appraisalPrice: 800000000, minPrice: 800000000, courtDept: '경매2계', status: '신건', date: formatDate(7) },
        { id: '2022타경114577', type: '아파트', region: '대전', address: '유성구 상대동 571 대전아이파크시티1단지 105동 15층 1502호', appraisalPrice: 1180000000, minPrice: 826000000, courtDept: '경매4계', status: '신건', date: formatDate(9) },
        { id: '2025타경3555', type: '아파트', region: '대전', address: '중구 태평동 551 버드내마을아파트 215동 3층 302호', appraisalPrice: 518000000, minPrice: 518000000, courtDept: '경매12계', status: '신건', date: formatDate(11) },
        { id: '2024타경12345', type: '아파트', region: '세종', address: '소담동 560 새샘마을 3단지 302동 1010호', appraisalPrice: 650000000, minPrice: 455000000, courtDept: '경매7계', status: '유찰 1회', date: formatDate(1) },
        { id: '2025타경7890', type: '오피스텔', region: '세종', address: '나성동 789 세종한신더휴리저브 2201호', appraisalPrice: 280000000, minPrice: 280000000, courtDept: '경매1계', status: '신건', date: formatDate(3, '14:00') },
        { id: '2024타경45678', type: '아파트', region: '세종', address: '다정동 901 가온마을 1단지 104동 502호', appraisalPrice: 520000000, minPrice: 364000000, courtDept: '경매4계', status: '유찰 1회', date: formatDate(8) },
        { id: '2025타경1122', type: '오피스텔', region: '세종', address: '어진동 110 세종비즈니스센터 9층 905호', appraisalPrice: 155000000, minPrice: 155000000, courtDept: '경매6계', status: '신건', date: formatDate(12) },
        { id: '2025타경9988', type: '아파트', region: '대전', address: '대덕구 법동 195-1 그린타운아파트 108동 902호', appraisalPrice: 275000000, minPrice: 275000000, courtDept: '경매2계', status: '신건', date: formatDate(14) }
    ];

    return allItemsPool.filter(item => {
        const itemDate = new Date(item.date.split(' ')[0]);
        return itemDate >= referenceDate && itemDate <= endDate;
    });
}
