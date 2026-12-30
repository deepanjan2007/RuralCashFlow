/* RuralCashFlow — Interactive Seasonal Cash-Flow Structuring Engine
 * Pure Vanilla JS with reactive SVG visualizations, demography-aware
 * capital stacking, scheme matching, localStorage scenario saving,
 * and context-aware advisory Q&A.
 */

(() => {
  'use strict';

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* State definitions */
  const state = {
    archetype: 'farmer',      // farmer | artisan | dairy
    region: 'maharashtra',    // maharashtra | up | tn | rajasthan | odisha
    turnover: 360000,
    capital: 120000,
    category: 'women',        // women | scst | shg | general
    collateral: 'none',       // none | land | equip
    risk: 'weather',          // weather | demand | inputs
    selectedMonth: 9,         // 0-11 (Oct default)
    productFilter: 'all'
  };

  /* Regional modifiers & authentic agro-economic seasonality */
  const REGIONS = {
    maharashtra: {
      name: 'Maharashtra (Vidarbha)',
      cropNote: 'Soybean, cotton & tur pulses',
      festivalPeak: 'Ganeshotsav & Diwali',
      shift: 0,
      weatherRiskMult: 1.15,
      stateBonus: 0.03,
      schemeTag: 'Maha-Agri / Annasaheb Patil Link'
    },
    up: {
      name: 'Uttar Pradesh (Eastern)',
      cropNote: 'Paddy, wheat & terracotta clusters',
      festivalPeak: 'Diwali & Chhath Puja',
      shift: 0,
      weatherRiskMult: 1.05,
      stateBonus: 0.02,
      schemeTag: 'UP ODOP Margin Support'
    },
    tn: {
      name: 'Tamil Nadu (Cauvery Delta)',
      cropNote: 'Kuruvai/Samba paddy & dairy',
      festivalPeak: 'Pongal & Deepavali',
      shift: 1, // shifted monsoon (Northeast Oct-Dec)
      weatherRiskMult: 1.0,
      stateBonus: 0.04,
      schemeTag: 'TN NEEDS / Mahalir Thittam'
    },
    rajasthan: {
      name: 'Rajasthan (Shekhawati)',
      cropNote: 'Bajra, mustard & handblock crafts',
      festivalPeak: 'Diwali & Winter Wedding Season',
      shift: -1,
      weatherRiskMult: 1.25,
      stateBonus: 0.03,
      schemeTag: 'Raj-Saras / Indira Mahila Shakti'
    },
    odisha: {
      name: 'Odisha (Coastal)',
      cropNote: 'Paddy, pulses & handloom craft',
      festivalPeak: 'Durga Puja & Raja Parba',
      shift: 0,
      weatherRiskMult: 1.2,
      stateBonus: 0.04,
      schemeTag: 'KALIA / Mission Shakti Link'
    }
  };

  /* Base 12-month revenue shares (sum = 1.00) & phase metadata */
  const ARCHETYPES = {
    farmer: {
      label: 'Smallholder Farmer',
      baseRate: 0.07,
      kccSubvention: 0.03, // drops to 4% effective for timely repayment
      subsidyProgram: 'PM-KISAN + KCC Subvention / State Input Grant',
      loanProgram: 'Kisan Credit Card (Seasonal Tranche)',
      insuranceProgram: 'PMFBY Weather-Index Crop Shield',
      savingsProgram: 'Harvest Sweep Recurring Deposit',
      shares: [0.06, 0.05, 0.12, 0.09, 0.03, 0.025, 0.02, 0.025, 0.05, 0.18, 0.21, 0.14],
      phases: [
        'Rabi Mid', 'Rabi Late', 'Rabi Harvest', 'Post-Harvest',
        'Fallow Lean', 'Sowing Prep', 'Monsoon Lean', 'Crop Growth',
        'Early Harvest', 'Kharif Peak', 'Kharif Peak', 'Mandi Sale'
      ],
      notes: [
        'Irrigation & top-dressing check. Light servicing from Rabi reserve.',
        'Low inflow; buffer draw recommended before March Rabi sale.',
        'Rabi sale window opens. Allocate 22% of surplus to sweep savings.',
        'Settle small Rabi tranche; pre-register for Kharif PMFBY cover.',
        'Lean summer month. Principal paused automatically under RuralCashFlow.',
        'Optimal Kharif input disbursement window (45 days before rains).',
        'Sowing & weeding costs peak. Interest-only moratorium active.',
        'Crop canopy growth; satellite moisture index monitored weekly.',
        'Early harvest cash starts arriving; light warm-up repayment.',
        'Peak Kharif mandi settlement. Largest principal step-up safely absorbed.',
        'Primary cotton/paddy payout. Bulk loan settlement + bonus subvention locked.',
        'Year-end surplus clears remaining balance and tops up lean-month buffer.'
      ],
      quarters: [
        { q: 'Q1 · Jan–Mar', title: 'Rabi Harvest & Close', desc: 'Harvest pulses/wheat and route 15% of mandi receipts into your summer lean-month sweep reserve.' },
        { q: 'Q2 · Apr–Jun', title: 'Pre-Sowing Credit Lock', desc: 'Trigger KCC input tranche by mid-May—45 days before monsoon—avoiding informal seed/fertilizer debt.' },
        { q: 'Q3 · Jul–Sep', title: 'Moratorium & Weather Cover', desc: 'Principal automatically pauses during monsoon growth while parametric rain triggers protect yield loss.' },
        { q: 'Q4 · Oct–Dec', title: 'Peak Settlement & Subvention', desc: 'Repay 58% of principal from Kharif sales to qualify for the 3% prompt-repayment interest subvention.' }
      ]
    },
    artisan: {
      label: 'Festive Artisan / Weaver',
      baseRate: 0.095,
      kccSubvention: 0.04, // PM Vishwakarma 5% cap effect
      subsidyProgram: 'PMEGP / PM Vishwakarma Margin & Toolkit Grant',
      loanProgram: 'Artisan Mudra Festive Working-Capital Line',
      insuranceProgram: 'Workshop Fire & Inventory Parametric Cover',
      savingsProgram: 'Off-Season Raw Material Sinking Fund',
      shares: [0.09, 0.07, 0.05, 0.04, 0.03, 0.025, 0.025, 0.04, 0.09, 0.21, 0.22, 0.11],
      phases: [
        'Wedding Peak', 'Late Wedding', 'Spring Slow', 'Off-Season',
        'Summer Lean', 'Monsoon Lean', 'Kiln Pause', 'Prep Window',
        'Bulk Orders', 'Festive Peak', 'Diwali/Peak', 'Year-End Sale'
      ],
      notes: [
        'Post-winter wedding orders sustain moderate repayment capacity.',
        'Good receivable realization; gradually build off-season clay/yarn stock.',
        'Demand softens after Holi; shift toward custom B2B catalog orders.',
        'Off-season begins. Repayment automatically steps down.',
        'Slow retail footfall; preserve working cash using interest-only buffer.',
        'Peak monsoon disrupts drying/kilns. Principal moratorium active.',
        'Optimal date to submit raw material tranche application for festive rush.',
        'Disburse yarn/clay/fuel capital now to buy at pre-festival wholesale rates.',
        'Wholesale trade fairs & advance deposits accelerate cash inflow.',
        'Highest production dispatch month—Navratri & Dussehra retail surge.',
        'Diwali & wedding peak pays out 43% of Q4 earnings; settle core tranche.',
        'Final winter haat sales clear balance and fund next year’s toolkit upgrade.'
      ],
      quarters: [
        { q: 'Q1 · Jan–Mar', title: 'Wedding Tail & Buffer', desc: 'Fulfill winter wedding orders and lock 12% into an off-season raw material sinking fund.' },
        { q: 'Q2 · Apr–Jun', title: 'Lean Protection Window', desc: 'Switch loan to interest-only moratorium while monsoon slows kiln/loom drying output.' },
        { q: 'Q3 · Jul–Sep', title: 'Festive Inventory Tranche', desc: 'Disburse working capital in early August—buying clay, dye, or yarn 18% cheaper before bulk rush.' },
        { q: 'Q4 · Oct–Dec', title: 'Peak Settlement & Repeat', desc: 'Settle 62% of working capital from Diwali/fair collections and activate inventory fire cover.' }
      ]
    },
    dairy: {
      label: 'Village Dairy & Kirana',
      baseRate: 0.105,
      kccSubvention: 0.025,
      subsidyProgram: 'PM-FME / Dairy & Women Micro-Enterprise Subsidy',
      loanProgram: 'SHG-Bank Linkage / Flexi Overdraft',
      insuranceProgram: 'Pashu Dhan Livestock & Spoilage Shield',
      savingsProgram: 'Daily Auto-Sweep Micro-RD',
      shares: [0.11, 0.09, 0.08, 0.055, 0.045, 0.045, 0.06, 0.075, 0.09, 0.125, 0.125, 0.10],
      phases: [
        'Pongal/Winter', 'Cool Surplus', 'Grain Restock', 'Summer Dip',
        'Fodder Peak', 'Heat Lean', 'Monsoon Flush', 'Festive Prep',
        'Steady Grow', 'Festive Dairy', 'Harvest High', 'Winter Flush'
      ],
      notes: [
        'High milk fat yield + Pongal/Makar Sankranti sweet demand boosts revenue.',
        'Healthy margins; replenish dry fodder reserves at lower post-harvest cost.',
        'Local grain procurement window for organic kirana inventory.',
        'Rising heat lowers milk output by 15–20%; EMI steps down gently.',
        'Peak fodder expense month; flexi buffer absorbs cost without distress.',
        'Pre-monsoon maintenance & livestock vaccination trigger window.',
        'Green fodder returns with rain; cash flow climbs back smoothly.',
        'Stock festive pulses, ghee & spices 40 days before Navratri/Diwali.',
        'Steady dairy + grocery sales; regular repayment cadence resumes.',
        'Festive ghee, paneer & dry-fruit demand lifts margin sharply.',
        'Peak winter flush + local harvest bonus sales maximize cash surplus.',
        'Strong year-end closure; top up micro-RD before next summer cycle.'
      ],
      quarters: [
        { q: 'Q1 · Jan–Mar', title: 'Winter Flush & Bulk Grain', desc: 'Capture peak winter milk yield and buy lentils/grains directly from harvest mandis.' },
        { q: 'Q2 · Apr–Jun', title: 'Summer Fodder Shield', desc: 'Step down principal 35% during heat stress; livestock heat-wave cover activates automatically.' },
        { q: 'Q3 · Jul–Sep', title: 'Festive Shelf Restocking', desc: 'Draw short-term flexi overdraft in late August for ghee, spices, and festive household packs.' },
        { q: 'Q4 · Oct–Dec', title: 'Peak Margin & Sweep', desc: 'Pay down overdraft during high-margin Diwali & wedding sales; sweep surplus into Micro-RD.' }
      ]
    }
  };

  /* Catalog of realistic Indian rural schemes, bank credit & insurance */
  const PRODUCTS = [
    {
      id: 'kcc',
      category: 'credit',
      provider: 'RRBs / PSU & Cooperative Banks',
      name: 'Kisan Credit Card (KCC) — Flexi Harvest',
      desc: 'Revolving seasonal working capital for crops, seeds, dairy, and fisheries with 3% interest subvention on timely harvest repayment.',
      rate: '4.0% eff. APR',
      ticket: '₹25k – ₹3L',
      bestFor: ['farmer', 'dairy'],
      bestCats: ['general', 'scst', 'women', 'shg'],
      window: '45 days before Kharif (May) & Rabi (Oct) sowing',
      docs: ['Aadhaar & PAN', 'Land record / RoR (or dairy cooperative card)', '2 passport photos & bank passbook'],
      tip: 'Bundle with PMFBY at the same bank branch before the cutoff date so interest subvention and weather protection move together.'
    },
    {
      id: 'vishwakarma',
      category: 'subsidy',
      provider: 'Ministry of MSME / Participating Banks',
      name: 'PM Vishwakarma Toolkit & Credit Stack',
      desc: 'Collateral-free ₹1L + ₹2L artisan tranches capped at 5% concessional interest plus ₹15,000 toolkit grant and skill stipend.',
      rate: '5.0% fixed',
      ticket: '₹1L – ₹3L',
      bestFor: ['artisan'],
      bestCats: ['general', 'scst', 'women', 'shg'],
      window: 'Open rolling · Apply by July before Diwali rush',
      docs: ['Aadhaar linked to mobile', 'Ration card / family ID', 'Traditional trade self-declaration'],
      tip: 'Claim the ₹15,000 toolkit e-voucher early so kiln/loom upgrades finish before peak festive orders arrive.'
    },
    {
      id: 'pmegp',
      category: 'subsidy',
      provider: 'KVIC / District Industries Centre',
      name: 'PMEGP Rural Margin Subsidy',
      desc: 'Back-ended capital subsidy covering 25% (general rural) to 35% (women, SC/ST, minority) of eligible micro-enterprise project cost.',
      rate: '25–35% grant',
      ticket: '₹1L – ₹20L',
      bestFor: ['artisan', 'dairy'],
      bestCats: ['women', 'scst', 'shg'],
      window: 'Q1–Q2 (Apr–Jul) for fastest district approval',
      docs: ['Project cash-flow report (exportable from RuralCashFlow)', 'Caste / women enterprise certificate', 'Rural location proof & Aadhaar'],
      tip: 'Use your RuralCashFlow 12-month repayment curve as supporting annexure for the bank manager appraisal.'
    },
    {
      id: 'pmfby',
      category: 'insurance',
      provider: 'AIC / Empaneled Agri Insurers',
      name: 'PMFBY + Parametric Rain Index',
      desc: 'Subsidized crop yield & weather protection where farmers pay only 1.5% (Rabi) or 2% (Kharif) premium—rest funded by Govt.',
      rate: '1.5–2% prem.',
      ticket: 'Up to ₹1.8L cover',
      bestFor: ['farmer'],
      bestCats: ['general', 'scst', 'women', 'shg'],
      window: 'Cutoff: Jul 31 (Kharif) · Dec 31 (Rabi)',
      docs: ['Sowing certificate / patwari note', 'Bank account & Aadhaar', 'KCC sanction sheet if loanee'],
      tip: 'Parametric satellite rain triggers speed up lean-month emergency liquidity before full crop-cutting surveys finish.'
    },
    {
      id: 'mudra_kishore',
      category: 'credit',
      provider: 'SFBs / NBFC-MFIs / Commercial Banks',
      name: 'Mudra Festive-Step-Up (Shishu/Kishore)',
      desc: 'Collateral-free micro-enterprise line customized by RuralCashFlow with 3-month lean moratorium and peak festive repayment.',
      rate: '9.2–12.5% APR',
      ticket: '₹30k – ₹5L',
      bestFor: ['artisan', 'dairy'],
      bestCats: ['general', 'women', 'scst', 'shg'],
      window: 'Apply 30–45 days before peak inventory month',
      docs: ['KYC (Aadhaar/PAN)', '6-month UPI / bank statement', 'Shop/artisan registration (Udyam)'],
      tip: 'Even small daily UPI QR receipts establish digital cash-flow history and reduce your APR by 1.5–2%.'
    },
    {
      id: 'shg_linkage',
      category: 'credit',
      provider: 'NRLM / Rural Cooperative & RRBs',
      name: 'SHG-Bank Linkage Flexi OD',
      desc: 'Group-backed low-interest credit for women self-help groups and FPOs—no land collateral needed, flexible internal repayment.',
      rate: '7.0% eff. APR',
      ticket: '₹50k – ₹4L',
      bestFor: ['dairy', 'artisan', 'farmer'],
      bestCats: ['women', 'shg', 'scst'],
      window: 'Any quarter with 6-month group savings track',
      docs: ['SHG resolution register', 'Member Aadhaar KYC', 'Panchasutra grading sheet'],
      tip: 'Combining SHG credit with a state subsidy interest refund (e.g., Mission Shakti / Mahalir) cuts net rate down toward 0–4%.'
    },
    {
      id: 'pashu_shield',
      category: 'insurance',
      provider: 'Public & Micro-Insurers',
      name: 'Pashu Dhan & Heatwave Parametric',
      desc: 'Dual cover for dairy cattle mortality plus automatic micro-payout when district summer temperatures exceed critical milk-drop thresholds.',
      rate: '2.8% prem.',
      ticket: 'Up to ₹1.2L cover',
      bestFor: ['dairy', 'farmer'],
      bestCats: ['general', 'women', 'scst', 'shg'],
      window: 'Enroll in Feb–Mar before peak summer heat',
      docs: ['Ear-tag cattle health certificate', 'Veterinarian valuation note', 'Owner Aadhaar & bank passbook'],
      tip: 'Heatwave payouts land directly in May–June, bridging fodder cost spikes without borrowing.'
    },
    {
      id: 'inventory_cover',
      category: 'insurance',
      provider: 'Rural Micro-Insurance Pools',
      name: 'Festive Stock Fire & Spoilage Cover',
      desc: 'Short-tenure 90-day surge cover protecting looms, terracotta kilns, and festive kirana stock during peak accumulation months.',
      rate: '0.65% / qtr',
      ticket: '₹50k – ₹5L cover',
      bestFor: ['artisan', 'dairy'],
      bestCats: ['general', 'women', 'scst', 'shg'],
      window: 'Activate Aug 15 ahead of peak inventory build',
      docs: ['Photo log of workshop/stock', 'Purchase invoices or supplier slips', 'Udyam / SHG ID'],
      tip: 'Pay only for the 3-month high-stock quarter instead of carrying expensive year-round commercial premiums.'
    },
    {
      id: 'sweep_rd',
      category: 'savings',
      provider: 'India Post Payments / RRBs',
      name: 'Seasonal Auto-Sweep Micro-RD',
      desc: 'Automatically skims 8–12% of harvest or Diwali UPI inflows into a liquid 6.9% reserve that releases penalty-free during lean months.',
      rate: '6.9% yield',
      ticket: 'From ₹250/mo',
      bestFor: ['farmer', 'artisan', 'dairy'],
      bestCats: ['general', 'women', 'scst', 'shg'],
      window: 'Enable ahead of peak Q4 harvest/festival payouts',
      docs: ['Zero-balance Jan Dhan or IPPB account', 'Aadhaar e-KYC', 'Auto-debit consent (UPI AutoPay)'],
      tip: 'A ₹18,000 peak-season sweep removes the need for emergency village borrowing during lean sowing months.'
    }
  ];

  /* Field Personas */
  const PERSONAS = {
    rameshwar: {
      archetype: 'farmer',
      region: 'maharashtra',
      turnover: 380000,
      capital: 140000,
      category: 'scst',
      collateral: 'land',
      risk: 'weather',
      selectedMonth: 6
    },
    gopal: {
      archetype: 'artisan',
      region: 'up',
      turnover: 280000,
      capital: 90000,
      category: 'scst',
      collateral: 'none',
      risk: 'demand',
      selectedMonth: 10
    },
    lakshmi: {
      archetype: 'dairy',
      region: 'tn',
      turnover: 540000,
      capital: 220000,
      category: 'women',
      collateral: 'equip',
      risk: 'inputs',
      selectedMonth: 4
    }
  };

  /* Helpers */
  const fmtINR = (n) => {
    const val = Math.round(n);
    return '₹' + val.toLocaleString('en-IN');
  };

  const rotateArray = (arr, shift) => {
    const len = arr.length;
    const s = ((shift % len) + len) % len;
    return arr.map((_, i) => arr[(i - s + len) % len]);
  };

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2800);
  }

  /* Core AI Financial Structuring Calculation */
  function computePlan() {
    const arch = ARCHETYPES[state.archetype];
    const reg = REGIONS[state.region];

    // Subsidy percentage logic based on demography & archetype
    let subsidyPct = 0.15;
    if (state.category === 'women' || state.category === 'scst') subsidyPct = 0.30;
    else if (state.category === 'shg') subsidyPct = 0.25;
    subsidyPct += reg.stateBonus;
    if (state.archetype === 'farmer') {
      subsidyPct = Math.min(subsidyPct, 0.28); // KCC subvention + state grant effective equivalent
    } else {
      subsidyPct = Math.min(subsidyPct, 0.35); // PMEGP rural cap
    }

    const subsidyAmt = Math.round(Math.min(state.capital * subsidyPct, 140000));
    const bufferAmt = Math.round(state.capital * 0.10); // 10% lean-month liquidity sweep
    const insuranceCoverage = Math.round(state.capital * 1.15);
    const insurancePrem = Math.round(
      state.capital *
      (state.archetype === 'farmer' ? 0.02 : state.risk === 'weather' ? 0.028 : 0.022) *
      reg.weatherRiskMult
    );
    const formalLoan = Math.max(0, state.capital - subsidyAmt);

    // Effective formal interest rate on loan portion
    let loanAPR = arch.baseRate;
    if (state.archetype === 'farmer') loanAPR = Math.max(0.04, arch.baseRate - arch.kccSubvention);
    else if (state.category === 'women' || state.category === 'shg') loanAPR -= 0.015;
    if (state.collateral === 'none') loanAPR += 0.014;
    if (state.collateral === 'land') loanAPR -= 0.008;
    loanAPR = Math.max(0.04, Math.min(0.135, loanAPR));

    const annualFormalInterest = Math.round(formalLoan * loanAPR + insurancePrem);
    const effectiveBlendedAPR = (annualFormalInterest / state.capital) * 100;

    // Comparison against informal village moneylender (~36% APR)
    const informalCost = Math.round(state.capital * 0.36);
    const annualSaved = Math.max(0, informalCost - annualFormalInterest);

    // Monthly cash flow & repayment curves
    const shares = rotateArray(arch.shares, reg.shift);
    const phases = rotateArray(arch.phases, reg.shift);
    const notes = rotateArray(arch.notes, reg.shift);

    // Total repayable on formal loan (simple annual cycle)
    const totalFormalRepay = Math.round(formalLoan * (1 + loanAPR));
    const flatBankRate = state.collateral === 'none' ? 0.145 : 0.115;
    const flatMonthlyEMI = Math.round((state.capital * (1 + flatBankRate)) / 12);

    const monthlyIncomes = shares.map((s) => Math.round(state.turnover * s));
    // Assume household must keep 56% of gross revenue for essential living & operating costs
    const disposableRatio = 0.44;

    // Determine lean months (below 5.5% of annual turnover)
    const isLean = shares.map((s) => s < 0.055);
    const leanCount = isLean.filter(Boolean).length;

    // Build flexible step-up EMI: token interest-only in lean months, proportional surplus in peak
    const leanToken = Math.round((formalLoan * loanAPR) / 14);
    const totalLeanTokens = leanCount * leanToken;
    const remainingToAllocate = Math.max(0, totalFormalRepay - totalLeanTokens);
    const nonLeanShareSum = shares.reduce((acc, s, idx) => acc + (isLean[idx] ? 0 : s), 0);

    const monthsData = MONTHS.map((m, i) => {
      const inc = monthlyIncomes[i];
      const maxSafe = Math.round(inc * disposableRatio);
      const flexEMI = isLean[i]
        ? Math.min(leanToken, Math.round(inc * 0.25))
        : Math.round(remainingToAllocate * (shares[i] / nonLeanShareSum));
      const flatDeficit = flatMonthlyEMI > maxSafe;
      const status = isLean[i] ? 'lean' : shares[i] >= 0.12 ? 'peak' : 'steady';
      return {
        index: i,
        month: m,
        income: inc,
        flexEMI,
        flatEMI: flatMonthlyEMI,
        flatDeficit,
        isLean: isLean[i],
        status,
        phase: phases[i],
        note: notes[i],
        safeCapacity: maxSafe
      };
    });

    const deficitMonthsCount = monthsData.filter((d) => d.flatDeficit).length;
    const peakMonthObj = monthsData.reduce((best, d) => (d.income > best.income ? d : best), monthsData[0]);

    return {
      arch,
      reg,
      subsidyPct,
      subsidyAmt,
      formalLoan,
      bufferAmt,
      insurancePrem,
      insuranceCoverage,
      loanAPR,
      effectiveBlendedAPR,
      annualSaved,
      flatMonthlyEMI,
      monthsData,
      leanCount,
      deficitMonthsCount,
      peakMonthObj
    };
  }

  /* Render Studio Outputs */
  function renderStudio(animate = false) {
    const out = document.getElementById('studio-output');
    if (animate && out) {
      out.classList.add('refreshing');
      setTimeout(() => out.classList.remove('refreshing'), 180);
    }

    const plan = computePlan();
    renderStudio._lastPlan = plan;

    // Update slider readouts
    document.getElementById('turnover-display').textContent = fmtINR(state.turnover);
    document.getElementById('capital-display').textContent = fmtINR(state.capital);

    // KPIs
    document.getElementById('kpi-apr').textContent = plan.effectiveBlendedAPR.toFixed(1) + '%';
    document.getElementById('kpi-apr-sub').textContent = `vs 36% informal (${(plan.loanAPR * 100).toFixed(1)}% loan line)`;
    document.getElementById('kpi-savings').textContent = fmtINR(plan.annualSaved);
    document.getElementById('kpi-subsidy').textContent = fmtINR(plan.subsidyAmt);
    document.getElementById('kpi-subsidy-sub').textContent = `${Math.round(plan.subsidyPct * 100)}% ${state.category === 'general' ? 'rural tier' : 'priority tier'}`;
    document.getElementById('kpi-protected').textContent = `${plan.leanCount} mo`;
    document.getElementById('kpi-protected-sub').textContent = plan.deficitMonthsCount > 0
      ? `vs ${plan.deficitMonthsCount} flat-EMI deficit mo`
      : 'smoothed step-up buffer';

    // Subtitle
    document.getElementById('chart-subtitle').textContent =
      `${plan.arch.label} in ${plan.reg.name} · Peak inflow in ${plan.peakMonthObj.month} (${fmtINR(plan.peakMonthObj.income)}). Tap any month below.`;

    // Render SVG Chart
    renderCashflowSVG(plan);
    renderMonthInspector(plan, state.selectedMonth);

    // Render Capital Stack
    renderCapitalStack(plan);

    // Render Timing Calendar
    renderQuarters(plan);

    // Re-score Products Catalog
    renderProducts(plan);
  }

  function renderCashflowSVG(plan) {
    const svg = document.getElementById('cashflow-svg');
    if (!svg) return;

    const W = 740;
    const H = 270;
    const padL = 56;
    const padR = 16;
    const padT = 20;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxVal = Math.max(
      ...plan.monthsData.map((d) => Math.max(d.income, d.flexEMI, d.flatEMI))
    ) * 1.15;

    const y = (val) => padT + plotH - (val / maxVal) * plotH;
    const step = plotW / 12;

    // Horizontal grid lines
    const ticks = 4;
    let markup = '';
    for (let t = 0; t <= ticks; t++) {
      const val = (maxVal / ticks) * t;
      const yy = y(val);
      const lbl = val >= 1000 ? '₹' + Math.round(val / 1000) + 'k' : '₹0';
      markup += `<line x1="${padL}" y1="${yy}" x2="${W - padR}" y2="${yy}" stroke="#E3DDD2" stroke-width="1" />`;
      markup += `<text x="${padL - 8}" y="${yy + 4}" text-anchor="end" font-size="11" fill="#6F7771" font-family="Plus Jakarta Sans, sans-serif">${lbl}</text>`;
    }

    // Highlight deficit zones subtly where flat EMI exceeds safe capacity
    plan.monthsData.forEach((d, i) => {
      const xCenter = padL + i * step + step / 2;
      if (d.isLean) {
        markup += `<rect x="${padL + i * step + 2}" y="${padT}" width="${step - 4}" height="${plotH}" rx="4" fill="#F4E6DD" opacity="0.55" />`;
      }
      if (i === state.selectedMonth) {
        markup += `<rect x="${padL + i * step + 1}" y="${padT - 2}" width="${step - 2}" height="${plotH + 4}" rx="6" fill="none" stroke="#1F5A41" stroke-width="1.5" stroke-dasharray="3,2" />`;
      }

      // Income bar
      const incW = Math.min(24, step * 0.44);
      const incH = Math.max(2, plotH - (y(d.income) - padT));
      markup += `<rect x="${xCenter - incW - 1}" y="${y(d.income)}" width="${incW}" height="${incH}" rx="4" fill="#E3C789" />`;

      // Flexible EMI bar
      const emiW = Math.min(18, step * 0.32);
      const emiH = Math.max(3, plotH - (y(d.flexEMI) - padT));
      const emiColor = d.isLean ? '#C2612E' : '#1F5A41';
      markup += `<rect x="${xCenter + 1}" y="${y(d.flexEMI)}" width="${emiW}" height="${emiH}" rx="3" fill="${emiColor}" />`;

      // X-axis month label
      markup += `<text x="${xCenter}" y="${H - 12}" text-anchor="middle" font-size="11.5" font-weight="${i === state.selectedMonth ? '700' : '500'}" fill="${i === state.selectedMonth ? '#1F5A41' : '#515C55'}" font-family="Plus Jakarta Sans, sans-serif">${d.month}</text>`;

      // Transparent interactive hit column
      markup += `<rect class="chart-hit" data-month="${i}" x="${padL + i * step}" y="${padT}" width="${step}" height="${plotH + padB}" fill="transparent" style="cursor:pointer;" />`;
    });

    // Flat Bank EMI warning dashed line
    const flatY = y(plan.flatMonthlyEMI);
    markup += `<line x1="${padL}" y1="${flatY}" x2="${W - padR}" y2="${flatY}" stroke="#C53B2B" stroke-width="2.2" stroke-dasharray="6,4" />`;
    markup += `<rect x="${W - padR - 118}" y="${flatY - 21}" width="118" height="17" rx="4" fill="#C53B2B" />`;
    markup += `<text x="${W - padR - 59}" y="${flatY - 9}" text-anchor="middle" font-size="10.2" font-weight="600" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif">Flat EMI ${fmtINR(plan.flatMonthlyEMI)}</text>`;

    svg.innerHTML = markup;

    svg.querySelectorAll('.chart-hit').forEach((rect) => {
      const mIdx = Number(rect.dataset.month);
      rect.addEventListener('click', () => {
        state.selectedMonth = mIdx;
        renderCashflowSVG(plan);
        renderMonthInspector(plan, mIdx);
      });
      rect.addEventListener('mouseenter', () => {
        state.selectedMonth = mIdx;
        renderMonthInspector(plan, mIdx);
      });
    });
  }

  function renderMonthInspector(plan, idx) {
    const d = plan.monthsData[idx];
    const el = document.getElementById('month-inspector');
    if (!el || !d) return;

    const badgeClass = d.status === 'lean' ? 'is-lean' : d.status === 'peak' ? 'is-peak' : '';
    const diff = d.flatEMI - d.flexEMI;
    const diffText = diff > 0
      ? `<span style="color:var(--green-dark); font-weight:700;">Saves ${fmtINR(diff)} liquidity</span>`
      : `<span style="color:var(--ink-soft);">Absorbed by peak surplus</span>`;

    el.innerHTML = `
      <div>
        <span class="inspector-month">${d.month}</span>
        <span class="inspector-phase ${badgeClass}">${d.phase}</span>
      </div>
      <div class="inspector-stats">
        <span>Income: <strong>${fmtINR(d.income)}</strong></span>
        <span>RuralCashFlow EMI: <strong style="color:var(--green-dark);">${fmtINR(d.flexEMI)}</strong></span>
        <span>Flat EMI: <strong style="color:${d.flatDeficit ? 'var(--danger)' : 'var(--ink)'};">${fmtINR(d.flatEMI)}${d.flatDeficit ? ' (Deficit)' : ''}</strong></span>
        <span>${diffText}</span>
      </div>
      <div class="inspector-note"><strong>Advisory Action:</strong> ${d.note}</div>
    `;
  }

  function renderCapitalStack(plan) {
    const bar = document.getElementById('stack-bar');
    const grid = document.getElementById('stack-grid');
    document.getElementById('stack-total-label').textContent = `Total Working Capital Plan: ${fmtINR(state.capital)}`;

    const totalVisual = plan.subsidyAmt + plan.formalLoan + plan.bufferAmt + plan.insurancePrem;
    const segments = [
      {
        title: 'Government Subsidy / Grant',
        amt: plan.subsidyAmt,
        color: '#C89B3C',
        desc: `${plan.arch.subsidyProgram}. Non-repayable margin layer cutting principal upfront (${Math.round(plan.subsidyPct * 100)}% tier).`
      },
      {
        title: 'Seasonal Formal Credit',
        amt: plan.formalLoan,
        color: '#1F5A41',
        desc: `${plan.arch.loanProgram} at ${(plan.loanAPR * 100).toFixed(1)}% eff. APR with ${plan.leanCount}-month lean step-down.`
      },
      {
        title: 'Micro-Insurance Shield',
        amt: plan.insurancePrem,
        color: '#C2612E',
        desc: `${plan.arch.insuranceProgram}. Protects up to ${fmtINR(plan.insuranceCoverage)} against ${state.risk} shocks.`
      },
      {
        title: 'Lean-Month Sweep Reserve',
        amt: plan.bufferAmt,
        color: '#3B6F8C',
        desc: `${plan.arch.savingsProgram}. Peak-month auto-skim (~6.9% yield) preventing distress borrowing.`
      }
    ];

    bar.innerHTML = segments.map((s) => {
      const pct = Math.max(4, (s.amt / totalVisual) * 100);
      return `<div class="stack-seg" style="width:${pct.toFixed(1)}%; background:${s.color};" title="${s.title}: ${fmtINR(s.amt)}"></div>`;
    }).join('');

    grid.innerHTML = segments.map((s) => `
      <div class="stack-item">
        <span class="stack-dot" style="background:${s.color};"></span>
        <div class="stack-item-body">
          <div class="stack-item-top">
            <span class="stack-item-title">${s.title}</span>
            <span class="stack-item-amt">${fmtINR(s.amt)}</span>
          </div>
          <p class="stack-item-desc">${s.desc}</p>
        </div>
      </div>
    `).join('');
  }

  function renderQuarters(plan) {
    const strip = document.getElementById('quarter-strip');
    strip.innerHTML = plan.arch.quarters.map((q) => `
      <div class="quarter-card">
        <div class="quarter-label">${q.q}</div>
        <div class="quarter-title">${q.title}</div>
        <p>${q.desc}</p>
      </div>
    `).join('');
  }

  /* Match Score Calculation & Product Catalog */
  function scoreProduct(p) {
    let score = 62;
    if (p.bestFor.includes(state.archetype)) score += 22;
    if (p.bestCats.includes(state.category)) score += 10;
    if (state.risk === 'weather' && p.category === 'insurance') score += 5;
    if (state.collateral === 'none' && (p.id === 'shg_linkage' || p.id === 'vishwakarma' || p.id === 'mudra_kishore')) score += 4;
    if (state.region === 'tn' && p.id === 'shg_linkage') score += 2;
    if (state.region === 'odisha' && p.id === 'pmfby') score += 2;
    return Math.min(99, Math.max(54, score));
  }

  function renderProducts() {
    const grid = document.getElementById('products-grid');
    if (!grid) return;

    const filtered = PRODUCTS
      .filter((p) => state.productFilter === 'all' || p.category === state.productFilter)
      .map((p) => ({ ...p, match: scoreProduct(p) }))
      .sort((a, b) => b.match - a.match);

    grid.innerHTML = filtered.map((p) => `
      <article class="product-card">
        <div class="product-top">
          <span class="product-cat">${p.category}</span>
          <span class="match-score ${p.match < 80 ? 'is-mid' : ''}">${p.match}% match</span>
        </div>
        <h3>${p.name}</h3>
        <div class="product-provider">${p.provider}</div>
        <p class="product-desc">${p.desc}</p>
        <div class="product-meta">
          <span><strong>${p.rate}</strong>Indicative Rate</span>
          <span style="text-align:right;"><strong>${p.ticket}</strong>Ticket / Cover</span>
        </div>
        <button type="button" class="btn btn-secondary btn-sm product-detail-btn" data-pid="${p.id}">View Eligibility &amp; Window</button>
      </article>
    `).join('');

    grid.querySelectorAll('.product-detail-btn').forEach((btn) => {
      btn.addEventListener('click', () => openProductModal(btn.dataset.pid));
    });
  }

  function openProductModal(pid) {
    const p = PRODUCTS.find((item) => item.id === pid);
    if (!p) return;
    const score = scoreProduct(p);
    const modal = document.getElementById('product-modal');
    const body = document.getElementById('modal-body');

    body.innerHTML = `
      <span class="eyebrow" style="margin-bottom:6px;">${p.category.toUpperCase()} · ${score}% Profile Match</span>
      <h2 id="modal-title" style="font-size:1.6rem; margin-bottom:6px;">${p.name}</h2>
      <p style="font-size:0.86rem; color:var(--ink-muted); margin-bottom:14px;">${p.provider}</p>
      <p style="font-size:0.95rem; color:var(--ink-soft);">${p.desc}</p>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:18px;">
        <div class="kpi-box">
          <div class="kpi-label">Indicative Rate</div>
          <div class="kpi-value" style="font-size:1.25rem;">${p.rate}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Optimal Window</div>
          <div style="font-size:0.86rem; font-weight:600; color:var(--ink);">${p.window}</div>
        </div>
      </div>
      <h4 style="margin-top:20px; font-family:var(--font-body); font-size:0.86rem; font-weight:700; text-transform:uppercase; letter-spacing:0.06em;">Required Documents</h4>
      <ul class="modal-list">
        ${p.docs.map((doc) => `<li>${doc}</li>`).join('')}
      </ul>
      <div class="modal-box"><strong>RuralCashFlow Advisory Tip:</strong> ${p.tip}</div>
      <div style="margin-top:20px; display:flex; gap:10px; flex-wrap:wrap;">
        <button type="button" class="btn btn-primary btn-sm" id="modal-add-brief">Bookmark to My Plan</button>
        <button type="button" class="btn btn-secondary btn-sm" id="modal-dismiss-btn">Close</button>
      </div>
    `;

    modal.classList.add('open');
    document.getElementById('modal-add-brief').addEventListener('click', () => {
      modal.classList.remove('open');
      showToast(`"${p.name}" flagged for your ${REGIONS[state.region].name} advisory brief.`);
    });
    document.getElementById('modal-dismiss-btn').addEventListener('click', () => {
      modal.classList.remove('open');
    });
  }

  /* Context-Aware Advisory Q&A Engine */
  function generateAdvice(question) {
    const q = question.toLowerCase();
    const p = renderStudio._lastPlan || computePlan();
    const leanMonths = p.monthsData.filter((d) => d.isLean).map((d) => d.month).join(', ');

    if (q.includes('pause') || q.includes('lean') || q.includes('moratorium') || q.includes('emi')) {
      return `For your ${p.arch.label.toLowerCase()} cycle in ${p.reg.name}, cash flow drops below 5.5% of annual turnover in <strong>${leanMonths || 'off-peak months'}</strong>. A flat ${fmtINR(p.flatMonthlyEMI)}/mo bank EMI creates <strong>${p.deficitMonthsCount} deficit months</strong>. RuralCashFlow shifts those months to a light interest-only token and clears principal during your peak (${p.peakMonthObj.month}: ${fmtINR(p.peakMonthObj.income)}).`;
    }
    if (q.includes('subsidy') || q.includes('claim') || q.includes('grant') || q.includes('pmegp')) {
      return `Based on your <strong>${state.category.toUpperCase()}</strong> profile in ${p.reg.name}, you qualify for roughly <strong>${fmtINR(p.subsidyAmt)} (${Math.round(p.subsidyPct * 100)}%)</strong> under <em>${p.arch.subsidyProgram}</em> (${p.reg.schemeTag}). Export your RuralCashFlow brief and submit it with Aadhaar, bank passbook, and category proof at least 45 days before the peak input window.`;
    }
    if (q.includes('delay') || q.includes('monsoon') || q.includes('rain') || q.includes('shock') || q.includes('risk')) {
      return `If ${state.archetype === 'farmer' ? 'monsoon' : 'peak demand'} shifts by 30 days, your embedded <strong>${p.arch.insuranceProgram}</strong> (premium ${fmtINR(p.insurancePrem)}, cover ${fmtINR(p.insuranceCoverage)}) activates parametric payout protection while your <strong>${fmtINR(p.bufferAmt)} Lean-Month Sweep Reserve</strong> absorbs immediate household bills without informal borrowing.`;
    }
    if (q.includes('moneylender') || q.includes('informal') || q.includes('compare') || q.includes('save') || q.includes('cost')) {
      return `Borrowing ${fmtINR(state.capital)} from an informal village lender at ~36% APR costs about <strong>${fmtINR(state.capital * 0.36)}/yr</strong> in interest. With RuralCashFlow blending ${fmtINR(p.subsidyAmt)} subsidy and a ${(p.loanAPR * 100).toFixed(1)}% formal tranche, your effective blended rate falls to <strong>${p.effectiveBlendedAPR.toFixed(1)}%</strong>—saving roughly <strong>${fmtINR(p.annualSaved)} every year</strong>.`;
    }
    if (q.includes('collateral') || q.includes('security') || q.includes('document')) {
      return state.collateral === 'none'
        ? `With <strong>no collateral</strong>, the engine prioritizes <strong>SHG-Bank Linkage</strong>, <strong>PM Vishwakarma</strong>, and <strong>Mudra Shishu/Kishore</strong> using UPI/passbook cash-flow proof instead of land deeds. Building 6 months of digital receipts lowers rates by another ~1.5%.`
        : `Your <strong>${state.collateral}</strong> profile unlocks lower-interest secured tranches (effective APR ~<strong>${(p.loanAPR * 100).toFixed(1)}%</strong>) and higher working-capital ceilings with zero extra guarantor delay.`;
    }
    return `For a ${p.arch.label.toLowerCase()} in ${p.reg.name} with ${fmtINR(state.turnover)} turnover, I recommend pairing <strong>${fmtINR(p.subsidyAmt)} subsidy</strong> with <strong>${fmtINR(p.formalLoan)} formal seasonal credit</strong> (${(p.loanAPR * 100).toFixed(1)}% APR), keeping ${p.leanCount} lean months (${leanMonths}) on moratorium. You save an estimated <strong>${fmtINR(p.annualSaved)}/yr</strong> vs. informal debt.`;
  }

  function appendAdviceMessage(text, isUser) {
    const box = document.getElementById('advisor-messages');
    if (!box) return;
    const div = document.createElement('div');
    div.className = `adv-msg ${isUser ? 'is-user' : 'is-ai'}`;
    div.innerHTML = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  /* Saved Scenarios (localStorage) */
  const STORAGE_KEY = 'ruralcashflow_saved_plans_v1';

  function getSavedPlans() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function renderSavedPlans() {
    const list = document.getElementById('saved-plan-list');
    if (!list) return;
    const plans = getSavedPlans();
    if (!plans.length) {
      list.innerHTML = '<div style="font-size:0.78rem; color:var(--ink-muted);">No saved plans yet. Click "Save Plan" to compare profiles.</div>';
      return;
    }
    list.innerHTML = plans.map((pl, idx) => `
      <div class="saved-plan-chip" data-idx="${idx}">
        <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
          <strong>${pl.label}</strong> · ${pl.apr}%
        </span>
        <button type="button" class="saved-plan-del" data-del="${idx}" aria-label="Remove saved plan">×</button>
      </div>
    `).join('');

    list.querySelectorAll('.saved-plan-chip').forEach((chip) => {
      chip.addEventListener('click', (e) => {
        if (e.target.dataset.del !== undefined) return;
        const pl = plans[Number(chip.dataset.idx)];
        if (!pl) return;
        Object.assign(state, pl.state);
        syncControlsFromState();
        renderStudio(true);
        showToast(`Loaded "${pl.label}"`);
      });
    });

    list.querySelectorAll('.saved-plan-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = plans.filter((_, i) => i !== Number(btn.dataset.del));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        renderSavedPlans();
      });
    });
  }

  function syncControlsFromState() {
    document.querySelectorAll('.studio-archetypes .seg-btn').forEach((b) => {
      const active = b.dataset.archetype === state.archetype;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.getElementById('region-select').value = state.region;
    document.getElementById('turnover-range').value = state.turnover;
    document.getElementById('capital-range').value = state.capital;
    document.getElementById('collateral-select').value = state.collateral;

    document.querySelectorAll('#category-choices .pill-choice').forEach((b) => {
      b.classList.toggle('active', b.dataset.cat === state.category);
    });
    document.querySelectorAll('#risk-choices .pill-choice').forEach((b) => {
      b.classList.toggle('active', b.dataset.risk === state.risk);
    });
  }

  /* Portfolio Impact Simulator */
  function updatePortfolioCalc() {
    const book = Number(document.getElementById('portfolio-range').value); // Cr
    const npa = Number(document.getElementById('npa-range').value); // %

    document.getElementById('portfolio-display').textContent = `₹${book} Cr`;
    document.getElementById('npa-display').textContent = `${npa.toFixed(1)}%`;

    const newNpa = npa * 0.58; // illustrative 42% slippage drop
    const savedCr = book * ((npa - newNpa) / 100);
    const households = Math.round((book * 10000000) / 120000);
    const attachRate = Math.min(86, Math.round(64 + (npa * 1.4)));

    document.getElementById('imp-saved-amt').textContent = `₹${savedCr.toFixed(2)} Cr`;
    document.getElementById('imp-new-npa').textContent = `${newNpa.toFixed(1)}%`;
    document.getElementById('imp-borrowers').textContent = households.toLocaleString('en-IN');
    document.getElementById('imp-attach').textContent = `${attachRate}%`;
  }

  /* Event Bindings */
  function bindEvents() {
    // Mobile nav toggle
    const mobileBtn = document.getElementById('mobile-nav-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    mobileBtn?.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(open));
    });
    mobileNav?.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        mobileBtn.setAttribute('aria-expanded', 'false');
      });
    });

    // Archetype tabs
    document.querySelectorAll('.studio-archetypes .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.archetype = btn.dataset.archetype;
        syncControlsFromState();
        renderStudio(true);
      });
    });

    // Footer quick archetype links
    document.querySelectorAll('[data-quick-arch]').forEach((link) => {
      link.addEventListener('click', () => {
        state.archetype = link.dataset.quickArch;
        syncControlsFromState();
        renderStudio(true);
      });
    });

    // Inputs
    document.getElementById('region-select').addEventListener('change', (e) => {
      state.region = e.target.value;
      renderStudio(true);
    });
    document.getElementById('turnover-range').addEventListener('input', (e) => {
      state.turnover = Number(e.target.value);
      renderStudio(false);
    });
    document.getElementById('capital-range').addEventListener('input', (e) => {
      state.capital = Number(e.target.value);
      renderStudio(false);
    });
    document.getElementById('collateral-select').addEventListener('change', (e) => {
      state.collateral = e.target.value;
      renderStudio(true);
    });

    document.querySelectorAll('#category-choices .pill-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        syncControlsFromState();
        renderStudio(true);
      });
    });

    document.querySelectorAll('#risk-choices .pill-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.risk = btn.dataset.risk;
        syncControlsFromState();
        renderStudio(true);
      });
    });

    // Save & Print buttons
    document.getElementById('save-plan-btn').addEventListener('click', () => {
      const plan = renderStudio._lastPlan || computePlan();
      const current = getSavedPlans();
      const shortNames = {
        maharashtra: 'Vidarbha',
        up: 'Eastern UP',
        tn: 'Tamil Nadu',
        rajasthan: 'Rajasthan',
        odisha: 'Odisha'
      };
      const shortReg = shortNames[state.region] || REGIONS[state.region].name;
      const capShort = state.capital >= 100000
        ? `₹${(state.capital / 100000).toFixed(state.capital % 100000 === 0 ? 0 : 1)}L`
        : `₹${Math.round(state.capital / 1000)}k`;
      const archShort = state.archetype === 'farmer' ? 'Farmer' : state.archetype === 'artisan' ? 'Artisan' : 'Dairy';
      const label = `${archShort} · ${shortReg} · ${capShort}`;
      const next = [{ label, apr: plan.effectiveBlendedAPR.toFixed(1), state: { ...state } }, ...current].slice(0, 4);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      renderSavedPlans();
      showToast('Scenario saved for side-by-side comparison.');
    });

    document.getElementById('print-plan-btn').addEventListener('click', () => {
      showToast('Opening printable advisory brief...');
      setTimeout(() => window.print(), 250);
    });

    // Advisor Q&A
    document.querySelectorAll('.prompt-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const q = chip.dataset.q;
        appendAdviceMessage(q, true);
        setTimeout(() => appendAdviceMessage(generateAdvice(q), false), 180);
      });
    });

    document.getElementById('advisor-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('advisor-input');
      const val = inp.value.trim();
      if (!val) return;
      appendAdviceMessage(val, true);
      inp.value = '';
      setTimeout(() => appendAdviceMessage(generateAdvice(val), false), 220);
    });

    // Product Filters
    document.querySelectorAll('#product-filters .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#product-filters .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.productFilter = btn.dataset.filter;
        renderProducts();
      });
    });

    // Persona loader buttons
    document.querySelectorAll('.load-persona-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = PERSONAS[btn.dataset.persona];
        if (!p) return;
        Object.assign(state, p);
        syncControlsFromState();
        renderStudio(true);
        document.getElementById('studio').scrollIntoView({ behavior: 'smooth' });
        showToast(`Loaded ${btn.dataset.persona.charAt(0).toUpperCase() + btn.dataset.persona.slice(1)}'s seasonal cycle.`);
      });
    });

    // Portfolio simulator sliders
    document.getElementById('portfolio-range').addEventListener('input', updatePortfolioCalc);
    document.getElementById('npa-range').addEventListener('input', updatePortfolioCalc);

    // Modal close
    const modal = document.getElementById('product-modal');
    document.getElementById('modal-close-btn').addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') modal.classList.remove('open');
    });
  }

  /* Initialize */
  function init() {
    syncControlsFromState();
    bindEvents();
    renderStudio(false);
    renderSavedPlans();
    updatePortfolioCalc();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ===== Animations ===== */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  function replay(el, cls) {
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
    clearTimeout(el['t_' + cls]);
    el['t_' + cls] = setTimeout(() => el.classList.remove(cls), 900);
  }

  function countUp(el) {
    const text = el.textContent;
    const target = parseFloat(text);
    const suffix = text.replace(/^[\d.]+/, '');
    const decimals = (text.match(/\.(\d+)/) || ['', ''])[1].length;
    const start = performance.now();
    (function tick(now) {
      const p = Math.min(Math.max((now - start) / 1200, 0), 1);
      el.textContent = p < 1 ? (target * (1 - Math.pow(1 - p, 3))).toFixed(decimals) + suffix : text;
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  function start() {
    document.querySelectorAll('.hero-metric-val').forEach(countUp);

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        observer.unobserve(el);
        if (el.id === 'cashflow-svg') return replay(el, 'rcf-bars');
        el.classList.replace('rcf-hide', 'rcf-show');
        // Remove afterwards so hover effects work again
        setTimeout(() => el.classList.remove('rcf-show'), 1500);
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.section-header, .problem-card, .studio-panel, .story-card').forEach((el) => {
      el.classList.add('rcf-hide');
      observer.observe(el);
    });

    const chart = document.getElementById('cashflow-svg');
    if (chart) observer.observe(chart);

    document.addEventListener('click', (e) => {
      if (chart && e.target.closest('[data-archetype], .load-persona-btn')) replay(chart, 'rcf-bars');
      const grid = document.getElementById('products-grid');
      if (grid && e.target.closest('#product-filters button')) replay(grid, 'rcf-pop');
    });

    window.addEventListener('beforeprint', () => {
      document.querySelectorAll('.rcf-hide').forEach((el) => el.classList.remove('rcf-hide'));
    });
  }

  // Farm shutter: shows on opening, then rolls up.
  const SCENE = '<svg class="rcf-scene" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
    '<circle class="rcf-sun" cx="310" cy="75" r="34" fill="#F4B942"/>' +
    '<path d="M0 120Q90 60 190 115T400 100V200H0Z" fill="#7FA05A"/>' +
    '<path d="M0 145Q120 105 240 140T400 130V200H0Z" fill="#4F7A3A"/>' +
    '<path d="M0 165H400V200H0Z" fill="#8A5A34"/>' +
    '<path d="M0 176H400M0 188H400" stroke="#6E4527" stroke-width="3"/>' +
    '<g transform="translate(55 100)"><path d="M-6 28L32 0L70 28Z" fill="#C9912F"/><rect x="4" y="28" width="56" height="34" fill="#B9693C"/><rect x="26" y="38" width="14" height="24" fill="#4A2C1A"/></g>' +
    '<g transform="translate(355 118)"><rect x="-4" y="10" width="8" height="40" fill="#5A3A22"/><circle r="22" fill="#2F5D2C"/></g>' +
    Array.from({ length: 16 }, (_, i) => '<g transform="translate(' + (12 + i * 25) + ' 182)"><g class="rcf-crop" style="animation-delay:-' + (i % 5) * 0.4 + 's"><path d="M0 0V-24M0 -12L-7 -20M0 -12L7 -20M0 -18L-6 -27M0 -18L6 -27" stroke="#E9C25A" stroke-width="2.4" fill="none" stroke-linecap="round"/></g></g>').join('') +
    '</svg>';

  function intro() {
    const root = document.documentElement;
    const shutter = document.createElement('div');
    shutter.className = 'rcf-shutter';
    shutter.setAttribute('role', 'region');
    shutter.setAttribute('aria-label', 'About RuralCashFlow');
    shutter.innerHTML = '<div class="rcf-shutter-body">' +
      '<h2>RuralCashFlow</h2>' +
      '<p>Loan repayments that grow and rest with your crops.</p>' +
      '<ul><li><span aria-hidden="true">🌾</span>Tell us your livelihood and region</li>' +
      '<li><span aria-hidden="true">📅</span>See a plan that eases payments in lean months</li>' +
      '<li><span aria-hidden="true">🤝</span>Match subsidies, insurance and savings</li></ul>' +
      '<button type="button">Skip</button></div>' + SCENE;

    document.body.append(shutter);

    let started = false;
    let timer;

    function open() {
      if (started) return;
      started = true;
      clearTimeout(timer);
      shutter.classList.add('is-hidden');
      shutter.style.transform = 'translateY(calc(-100% - 12px))';
      root.classList.remove('rcf-intro');
      scrollHandle();
      start();
    }

    root.classList.add('rcf-intro');
    shutter.addEventListener('click', open); // Skip button, or a tap anywhere
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(); });
    timer = setTimeout(open, 6000);
  }

  // Wheat handle on the right edge: drag it to move anywhere on the page.
  function scrollHandle() {
    const handle = document.createElement('div');
    handle.className = 'rcf-scroll';
    handle.setAttribute('aria-hidden', 'true');
    handle.innerHTML = '<span class="rcf-scroll-label"></span><span>🌾</span>';
    document.body.appendChild(handle);
    const label = handle.firstChild;
    const names = [['#top', 'Home'], ['#problem', 'The Gap'], ['#studio', 'Studio'],
      ['#products', 'Schemes'], ['#stories', 'Field Cycles'], ['#partners', 'For Lenders']];

    const TOP = 84;
    const track = () => Math.max(window.innerHeight - TOP - handle.offsetHeight - 16, 1);
    const max = () => Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    let grab = null;

    function update() {
      handle.style.transform = 'translateY(' + Math.min(Math.max(window.scrollY / max(), 0), 1) * track() + 'px)';
      let name = 'Home';
      names.forEach(([id, text]) => {
        const el = document.querySelector(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight / 3) name = text;
      });
      label.textContent = name;
    }

    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      grab = e.clientY - handle.getBoundingClientRect().top;
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('is-dragging');
    });
    handle.addEventListener('pointermove', (e) => {
      if (grab === null) return;
      const p = Math.min(Math.max((e.clientY - grab - TOP) / track(), 0), 1);
      window.scrollTo({ top: p * max(), behavior: 'instant' });
      update();
    });
    const release = () => { grab = null; handle.classList.remove('is-dragging'); };
    handle.addEventListener('pointerup', release);
    handle.addEventListener('pointercancel', release);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intro);
  else intro();
})();
