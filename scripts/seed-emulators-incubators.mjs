// Ordinary incubator companies for the local emulators (used by seed-emulators.mjs): every staff role, programmes,
// an interventions catalogue, SMEs with accepted applications, confirmed growth plans, assigned interventions,
// compliance documents and appointments, plus pending applications. None of it uses the awareness training module,
// so the regular app can be checked next to it. Record shapes follow scripts/seed-rcm-smes.cjs and the pages that
// read them; ids are fixed, so re-running restores the same records.

const AREAS = {
    'Financial Management': ['Cash Flow & Budgeting Workshop', 'Bookkeeping Systems Setup'],
    'Marketing & Sales': ['Marketing Strategy Development', 'Sales Pipeline Coaching'],
    'Digital Transformation': ['Digital Tools Onboarding', 'Website & E-commerce Setup'],
    'Operations & Compliance': ['Compliance Readiness Review', 'Standard Operating Procedures Workshop'],
    'Governance & Leadership': ['Business Plan Refresh', 'Governance & Leadership Coaching'],
    'Access to Markets': ['Tender Readiness Coaching', 'Market Access Facilitation'],
    'Health, Safety & Environment': ['Food Safety & Hygiene Audit', 'Workplace Safety Induction'],
    'People & HR': ['Job Descriptions & Organogram', 'Staff Performance Reviews'],
}
const COMPLIANCE = [
    { key: 'id-document', type: 'ID document' },
    { key: 'cipc-registration', type: 'CIPC registration' },
    { key: 'tax-compliance', type: 'Tax compliance (PIN or clearance)' },
]
// Where a company's SMEs are, unless a company says otherwise (the Zimbabwean demo hub does).
const SA_PLACE = { province: 'Gauteng', city: 'Johannesburg', hub: 'Johannesburg Hub', phone: '+2782', address: '12 Main Road, Johannesburg', beeLevel: 'Level 1' }
// Assignment states, as seed-rcm-smes.cjs writes them.
const STATES = {
    completed: { status: 'completed', assigneeStatus: 'accepted', participantStatus: 'accepted', assigneeCompletionStatus: 'done', participantCompletionStatus: 'confirmed', progress: 100 },
    inProgress: { status: 'in_progress', assigneeStatus: 'accepted', participantStatus: 'accepted', assigneeCompletionStatus: 'pending', participantCompletionStatus: 'pending', progress: 55 },
    overdue: { status: 'pending', assigneeStatus: 'accepted', participantStatus: 'pending', assigneeCompletionStatus: 'pending', participantCompletionStatus: 'pending', progress: 10 },
    pending: { status: 'pending', assigneeStatus: 'pending', participantStatus: 'pending', assigneeCompletionStatus: 'pending', participantCompletionStatus: 'pending', progress: 0 },
}
const BUCKETS = [['completed', 'inProgress', 'overdue'], ['completed', 'completed', 'pending'], ['inProgress', 'pending', 'overdue']]
const slug = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

// A SWOT per SME, in the shape scripts/seed-swot-and-outcomes.cjs writes on live data: `swotItems` (each tied to an
// area of support) and the plain `swot` lists older screens read. Weaknesses and threats sit in the areas the SME's
// plan covers, so the diagnostic plan shows what each intervention is for.
const SWOT_TEXT = {
    'Financial Management': { weaknesses: 'No monthly management accounts or cash-flow forecast', threats: 'Late-paying customers strain cash flow', strengths: 'Healthy gross margins on core products', opportunities: 'Funding readiness would open access to development finance' },
    'Marketing & Sales': { weaknesses: 'No structured sales pipeline or follow-up process', threats: 'Larger competitors winning on price and visibility', strengths: 'Loyal repeat customers and a good local reputation', opportunities: 'Growing demand in nearby markets' },
    'Governance & Leadership': { weaknesses: 'Roles and responsibilities are not documented', threats: 'Key-person dependency on the founder', strengths: 'Committed founder with a clear vision', opportunities: 'Mentors available through the programme' },
    'Digital Transformation': { weaknesses: 'Records kept on paper or loose spreadsheets', threats: 'Competitors are moving sales online', strengths: 'Already takes payments digitally', opportunities: 'Low-cost tools can automate invoicing and stock' },
    'Operations & Compliance': { weaknesses: 'No written operating procedures', threats: 'Compliance gaps could block large contracts', strengths: 'Reliable, on-time delivery', opportunities: 'Supplier-development programmes want compliant SMEs' },
    'Access to Markets': { weaknesses: 'Sells into only one customer segment', threats: 'Dependence on one or two large customers', strengths: 'Established relationships with local buyers', opportunities: 'Public-sector procurement set-asides' },
    'Health, Safety & Environment': { weaknesses: 'No written food-safety or hygiene procedures', threats: 'Retail buyers require a food-safety audit before listing', strengths: 'Clean, well-run production space', opportunities: 'An audited site can supply supermarkets' },
    'People & HR': { weaknesses: 'Staff roles and targets are not written down', threats: 'Growth stalls when everything depends on the owner', strengths: 'A small, loyal team', opportunities: 'Clear roles free the owner to grow the business' },
}
const swotFor = (planAreas) => {
    const areas = [...new Set(planAreas)]
    const items = [
        ...areas.map((area) => ({ quadrant: 'weaknesses', text: SWOT_TEXT[area].weaknesses, areaOfSupport: area })),
        { quadrant: 'threats', text: SWOT_TEXT[areas[0]].threats, areaOfSupport: areas[0] },
        { quadrant: 'strengths', text: SWOT_TEXT[areas.at(-1)].strengths, areaOfSupport: areas.at(-1) },
        { quadrant: 'opportunities', text: SWOT_TEXT[areas[0]].opportunities, areaOfSupport: areas[0] },
    ]
    const lists = { strengths: [], weaknesses: [], opportunities: [], threats: [] }
    items.forEach((item) => lists[item.quadrant].push(item.text))
    return { swot: lists, swotItems: items }
}

const COMPANIES = [
    {
        code: 'DEMO',
        name: 'Demo Incubator',
        domain: 'demo-incubator.test',
        tier: 'premium', // Agentic home on, like most live companies
        staff: [
            { key: 'director', role: 'director', name: 'Dineo Director' },
            { key: 'projectadmin', uid: 'demo-projectadmin', role: 'projectadmin', name: 'Demo Project Admin' },
            { key: 'operations', role: 'operations', name: 'Olwethu Operations' },
            { key: 'consultant', role: 'consultant', name: 'Nomsa Consultant' },
            { key: 'consultant2', role: 'consultant', name: 'Kagiso Consultant' },
            { key: 'reception', role: 'admin', name: 'Rethabile Reception' },
            { key: 'funder', role: 'funder', name: 'Fikile Funder', programmes: ['accelerator'] },
        ],
        programmes: [
            { key: 'accelerator', name: 'Demo Growth Accelerator 2026', areas: ['Financial Management', 'Marketing & Sales', 'Governance & Leadership'] },
            { key: 'digital', name: 'Digital Readiness Programme 2026', areas: ['Digital Transformation', 'Operations & Compliance'] },
        ],
        smes: [
            { programme: 'accelerator', business: 'Ubuntu Harvest', owner: 'Thandiwe Dlamini', sector: 'Agro-processing', login: 'sme' },
            { programme: 'accelerator', business: 'Ilanga Solar Farms', owner: 'Bongani Nkosi', sector: 'Renewable Energy' },
            { programme: 'accelerator', business: 'Bophelo Organics', owner: 'Refilwe Mokoena', sector: 'Health & Wellness' },
            { programme: 'accelerator', business: 'Sakhile Grain Mill', owner: 'Themba Khumalo', sector: 'Manufacturing' },
            { programme: 'digital', business: 'Karoo Wool Traders', owner: 'Palesa Radebe', sector: 'Retail & Trade' },
            { programme: 'digital', business: 'Lwazi Seedlings', owner: 'Ayanda Sithole', sector: 'Agro-processing' },
        ],
        pendingApplications: [
            { programme: 'accelerator', business: 'Umoya Tea Estate', owner: 'Mbali Zulu', sector: 'Agro-processing' },
            { programme: 'digital', business: 'Kwena Feeds', owner: 'Kabelo Molefe', sector: 'Manufacturing' },
        ],
    },
    {
        code: 'UGH',
        name: 'Ubuntu Growth Hub',
        domain: 'ubuntu-growth.test',
        tier: 'standard', // no Agentic home
        staff: [
            { key: 'director', role: 'director', name: 'Lindiwe Director' },
            { key: 'operations', role: 'operations', name: 'Sipho Operations' },
            { key: 'consultant', role: 'consultant', name: 'Busisiwe Consultant' },
        ],
        programmes: [
            { key: 'agri', name: 'Agri Enterprise Programme 2026', areas: ['Financial Management', 'Access to Markets'] },
        ],
        smes: [
            { programme: 'agri', business: 'Masakhane Poultry', owner: 'Nokuthula Baloyi', sector: 'Agro-processing', login: 'sme' },
            { programme: 'agri', business: 'Imvelo Compost', owner: 'Sizwe Ndlovu', sector: 'Agro-processing' },
            { programme: 'agri', business: 'Vula Vineyards', owner: 'Zodwa Mbeki', sector: 'Agro-processing' },
        ],
        pendingApplications: [
            { programme: 'agri', business: 'Dumisani Beekeeping', owner: 'Dumisani Zungu', sector: 'Agro-processing' },
        ],
    },
]

// A fictional Zimbabwean incubator for the "Foundations" video (video/src/foundations): money in US dollars,
// Zimbabwean places, phone numbers and compliance documents. Emulators only (seed-emulators.mjs leaves it out of
// --live). "Nhimbe" is the Shona tradition of neighbours coming together to work a field or build a house.
// Nzungu Foods (Rutendo) is the film's main business; her revenue climbs as the support lands.
export const ZIMBABWE = {
    code: 'NEH',
    name: 'Nhimbe Enterprise Hub',
    domain: 'nhimbe-hub.test',
    tier: 'premium',
    country: 'ZW',
    currency: 'USD',
    budget: 120000,
    revenueBase: 2400,
    revenueStep: 900,
    place: { province: 'Harare', city: 'Harare', hub: 'Harare Hub', phone: '+26377', address: '14 Msasa Road, Harare', beeLevel: null },
    compliance: [
        { key: 'id-document', type: 'National ID' },
        { key: 'company-registration', type: 'Certificate of incorporation' },
        { key: 'tax-clearance', type: 'ZIMRA tax clearance (ITF263)' },
    ],
    staff: [
        { key: 'director', role: 'director', name: 'Chipo Marufu' },
        { key: 'operations', role: 'operations', name: 'Tatenda Moyo' },
        { key: 'consultant', role: 'consultant', name: 'Farai Ncube' },
        { key: 'consultant2', role: 'consultant', name: 'Nyasha Chikwanha' },
        { key: 'funder', role: 'funder', name: 'Rudo Sibanda', programmes: ['growth'] },
    ],
    programmes: [
        { key: 'growth', name: 'Nhimbe Growth Programme 2026', areas: ['Financial Management', 'Marketing & Sales', 'Health, Safety & Environment', 'People & HR'] },
        { key: 'agri', name: 'Agribusiness Accelerator 2026', areas: ['Access to Markets', 'Governance & Leadership', 'Digital Transformation'] },
    ],
    smes: [
        { programme: 'growth', business: 'Nzungu Foods', owner: 'Rutendo Gumbo', gender: 'Female', sector: 'Food processing', login: 'sme', province: 'Harare', city: 'Harare', revenue: [3100, 3150, 3300, 3600, 3950, 4400, 4900, 5400] },
        { programme: 'agri', business: 'Goromonzi Fresh Greens', owner: 'Tafadzwa Mukono', gender: 'Male', sector: 'Agriculture', province: 'Mashonaland East', city: 'Goromonzi' },
        { programme: 'growth', business: 'Belmont Metalworks', owner: 'Mthulisi Ndlovu', gender: 'Male', sector: 'Manufacturing', province: 'Bulawayo', city: 'Bulawayo' },
        { programme: 'growth', business: 'Sakubva Stitches', owner: 'Fadzai Nyamande', gender: 'Female', sector: 'Clothing & textiles', province: 'Manicaland', city: 'Mutare' },
        { programme: 'agri', business: 'Midlands Solar Installers', owner: 'Tapiwa Chirwa', gender: 'Male', sector: 'Renewable Energy', province: 'Midlands', city: 'Gweru' },
        { programme: 'agri', business: 'Chinhoyi Layers', owner: 'Memory Zhou', gender: 'Female', sector: 'Poultry', province: 'Mashonaland West', city: 'Chinhoyi' },
    ],
    pendingApplications: [
        {
            programme: 'growth', business: 'Masvingo Honey Co.', owner: 'Blessing Mhlanga', gender: 'Female', sector: 'Agro-processing', province: 'Masvingo', city: 'Masvingo',
            motivation: 'We buy raw honey from 40 beekeepers around Masvingo and sell it in jars at markets and to two hotels. We want to supply supermarkets, and need help with packaging, food-safety certification and proper records.',
            challenges: 'Our records are in a notebook, we do not know our true cost per jar, and the buyers we speak to ask for certification we do not have yet.',
            ai: { score: 78, recommendation: 'Accepted', justification: 'An established supplier network and steady demand. The gaps are record keeping, costing and food-safety certification, which the programme’s finance and food-safety support covers.' },
            documents: ['ID document', 'Proof of address', 'Tax compliance (PIN or clearance)'],
        },
        {
            programme: 'agri', business: 'Kariba Fish Farm', owner: 'Takudzwa Shumba', gender: 'Male', sector: 'Aquaculture', province: 'Mashonaland West', city: 'Kariba',
            motivation: 'We farm bream in cages on Lake Kariba and sell to traders from Harare. We want to grow to a second cage site and sell directly to restaurants.',
            challenges: 'Feed prices change every month and we have no budget or cash-flow plan to show a lender.',
            ai: { score: 71, recommendation: 'Accepted', justification: 'A working operation with room to grow. Needs a budget and cash-flow plan before taking on finance.' },
            documents: ['ID document', 'Proof of address'],
        },
    ],
}

/**
 * Writes the companies and their records. `seedPerson` (from seed-emulators.mjs) creates a sign-in, profile and
 * signed agreements; `signature` is a stored signature to give every seeded person.
 * Returns the sign-ins created, for the summary table.
 */
export const seedIncubators = async ({ db, Timestamp, FieldValue, seedPerson, signature, day, includeZimbabwe = false }) => {
    const ts = (date) => Timestamp.fromDate(date)
    const daysFromNow = (offset, hour = 9) => {
        const date = new Date()
        date.setHours(hour, 0, 0, 0)
        date.setDate(date.getDate() + offset)
        return date
    }
    const signIns = []
    let records = 0

    for (const company of includeZimbabwe ? [...COMPANIES, ZIMBABWE] : COMPANIES) {
        const { code } = company
        const place = company.place || SA_PLACE
        const compliance = company.compliance || COMPLIANCE
        const zw = company.country === 'ZW'
        const people = Object.fromEntries(company.staff.map((person) => [person.key, {
            ...person,
            uid: person.uid || `${code.toLowerCase()}-${person.key}`,
            email: `${person.key}@${company.domain}`,
        }]))
        const programmes = Object.fromEntries(company.programmes.map((programme) => [programme.key, { ...programme, id: `${code.toLowerCase()}-prog-${programme.key}` }]))
        const consultants = Object.values(people).filter((person) => person.role === 'consultant')
        const director = people.director

        await db.doc(`companies/${code}`).set({
            companyCode: code,
            name: company.name,
            companyName: company.name,
            status: 'active',
            locked: true,
            ownerUid: director.uid,
            ownerEmail: director.email,
            consultantLabel: 'Consultants',
            hasDepartments: false,
            hasBranches: false,
            smeOnboardingModel: 'self_application',
            smeDivisionModel: 'ops_assign_smes_to_consultants',
            assignmentModel: 'ops_assign_consultant',
            interventionScopeModel: 'program_specific',
            interventionDeliveryRoles: ['consultant', 'projectadmin', 'operations'],
            subscription: { tier: company.tier, addOns: [] },
            ...(company.country ? { country: company.country, currency: company.currency } : {}),
            seededBy: 'emulators',
        })

        for (const person of Object.values(people)) {
            await seedPerson({
                uid: person.uid,
                email: person.email,
                name: person.name,
                role: person.role,
                companyCode: code,
                companyName: company.name,
                signature,
                extra: {
                    ...(person.role === 'director' ? { systemSettingsConfigured: true, systemSettingsCompanyCode: code } : {}),
                    ...(person.programmes ? { assignedProgramIds: person.programmes.map((key) => programmes[key].id) } : {}),
                },
            })
            signIns.push({ email: person.email, role: person.role, note: company.name })
        }

        const batch = db.batch()
        const put = (path, data) => {
            batch.set(db.doc(path), data)
            records += 1
        }

        for (const programme of Object.values(programmes)) {
            put(`programs/${programme.id}`, {
                name: programme.name,
                title: programme.name,
                description: `${programme.name} for small businesses in ${company.name}'s network.`,
                type: 'Incubation',
                status: 'Active',
                cohortYear: '2026',
                startDate: ts(new Date('2026-02-02T08:00:00Z')),
                endDate: ts(new Date('2026-12-11T15:00:00Z')),
                budget: company.budget ?? 1500000,
                maxCapacity: 20,
                assignedAdmin: people.projectadmin?.email || director.email,
                openToExternalSmes: false,
                intakeMode: 'application',
                companyCode: code,
                eligibilityCriteria: {},
                onboardingQuestions: [],
                interventionPolicy: { mode: 'sme_choice', sourceScope: 'company', forcedInterventionIds: [], forcedInterventions: [], allowSmeSelection: true, maxSelections: null },
                complianceRequirements: compliance.map((item) => ({ name: item.type, required: true })),
                agentSupportMode: 'simultaneous',
                seededBy: 'emulators',
                createdAt: ts(new Date('2026-01-15T08:00:00Z')),
                updatedAt: FieldValue.serverTimestamp(),
            })
            for (const area of programme.areas) {
                for (const title of AREAS[area]) {
                    put(`interventions/${code}__${slug(title)}`, {
                        companyCode: code,
                        areaOfSupport: area,
                        interventionTitle: title,
                        isCompulsory: 'no',
                        isRecurring: 'no',
                        durationTerm: 'short_term',
                        executionMode: 'single_session',
                        scopeType: 'program',
                        programId: programme.id,
                        departmentId: null,
                        deliveryStrategy: 'human_only',
                        agentId: null,
                        reviewRequired: false,
                        reviewerType: null,
                        outcomeDefinition: { outcomeType: 'process_implemented', intendedOutcome: `${title} completed and in use`, deliverableName: title, deliverableRequired: true, followUpDays: 60 },
                        createdAt: '2026-01-20T08:00:00.000Z',
                    })
                }
            }
        }

        company.smes.forEach((sme, index) => {
            const programme = programmes[sme.programme]
            const login = sme.login ? { uid: `${code.toLowerCase()}-${sme.login}`, email: `${sme.login}@${company.domain}` } : null
            const participantId = login ? login.uid : `${code.toLowerCase()}-participant-${index + 1}`
            const applicationId = `${code.toLowerCase()}-application-${index + 1}`
            const email = login ? login.email : `${slug(sme.owner)}@${slug(sme.business)}.test`
            const consultant = consultants[index % consultants.length]
            const acceptedAt = daysFromNow(-150 + index * 9)
            const titles = programme.areas.flatMap((area) => AREAS[area].map((title) => ({ area, title })))
            const plan = [0, 1, 2].map((offset) => titles[(index + offset * 2) % titles.length])
            const buckets = BUCKETS[index % BUCKETS.length]
            const assignmentIds = plan.map((_, item) => `${code.toLowerCase()}-assignment-${index + 1}-${item + 1}`)
            const required = plan.map((item, position) => ({ id: assignmentIds[position], interventionId: slug(item.title), title: item.title, areaOfSupport: item.area }))
            const completed = required.filter((_, position) => buckets[position] === 'completed').map(({ id, interventionId, title }) => ({ id, interventionId, title }))
            const months = Array.from({ length: 8 }, (_, back) => {
                const date = new Date()
                date.setDate(1)
                date.setMonth(date.getMonth() - (7 - back))
                return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
            })
            const revenueStart = (company.revenueBase ?? 60000) + index * (company.revenueStep ?? 35000)
            const revenueHistory = Object.fromEntries(months.map((month, position) => [month, sme.revenue ? sme.revenue[position] : Math.round(revenueStart * (1 + position * (index % 3 === 2 ? -0.02 : 0.04)) / 100) * 100]))
            const headcountHistory = Object.fromEntries(months.map((month, position) => [month, 3 + (index % 4) + Math.floor(position / 3)]))
            const phone = `${place.phone}${String(1000000 + index * 7331).slice(0, 7)}`
            const gender = sme.gender || (index % 3 === 1 ? 'Male' : 'Female')
            const province = sme.province || place.province
            const city = sme.city || place.city
            const base = {
                businessName: sme.business, participantName: sme.owner, email, phone, sector: sme.sector,
                programId: programme.id, programName: programme.name, companyCode: code,
            }
            const swot = swotFor(plan.map((item) => item.area))

            put(`participants/${participantId}`, {
                ...base,
                ...swot,
                ...(login ? { uid: login.uid } : {}),
                applicationId, applicantProfileId: login ? login.uid : null, businessProfileId: login ? login.uid : null, departmentId: null,
                gender, stage: 'Early growth', province, ...(place.beeLevel ? { beeLevel: place.beeLevel } : {}),
                status: 'active', revenue: revenueHistory[months[months.length - 1]], employeeCount: headcountHistory[months[months.length - 1]],
                revenueHistory: { monthly: revenueHistory }, headcountHistory: { monthly: headcountHistory },
                acceptedAt: ts(acceptedAt), onboardedAt: ts(acceptedAt), seededBy: 'emulators', createdAt: ts(acceptedAt), updatedAt: FieldValue.serverTimestamp(),
            })
            // The Zimbabwean hub's SMEs have also reported their monthly figures in the app (the SME metrics page, impact
            // analysis and the director's portfolio read these), every month but the current one.
            if (zw) {
                put(`monthlyPerformance/${participantId}`, { participantId, email, seededBy: 'emulators', updatedAt: FieldValue.serverTimestamp() })
                months.slice(0, -1).forEach((month, position) => {
                    const [year, monthNumber] = month.split('-').map(Number)
                    const reportedAt = new Date(year, monthNumber, 3, 10)
                    // The app keys a month as "November 2026" (IncubateeMetricsPage's monthId).
                    const label = `${new Date(year, monthNumber - 1, 1).toLocaleString('en-GB', { month: 'long' })} ${year}`
                    put(`monthlyPerformance/${participantId}/history/${label}`, {
                        month: label, revenue: revenueHistory[month], headPermanent: headcountHistory[month], headTemporary: 1 + (position % 2),
                        orders: Math.round(revenueHistory[month] / 25), customers: 30 + position * 6,
                        reportedSections: ['revenue', 'employees', 'sales'],
                        seededBy: 'emulators', createdAt: ts(reportedAt), updatedAt: ts(reportedAt),
                    })
                })
            }
            put(`applications/${applicationId}`, {
                ...base,
                uid: login ? login.uid : null, userId: login ? login.uid : null, applicantProfileId: login ? login.uid : null, businessProfileId: login ? login.uid : null,
                participantId, gender, stage: 'Early growth', province, city, hub: place.hub,
                ageGroup: '25-34', age: 31 + index, yearsOfTrading: 2 + index, ...(place.beeLevel ? { beeLevel: place.beeLevel } : {}), disabilityStatus: 'None', educationLevel: 'Diploma',
                employmentStatus: 'Self-employed', maritalStatus: 'Single', locationType: 'Urban', youthOwnedPercent: 50, femaleOwnedPercent: gender === 'Female' ? 100 : 0, ...(zw ? {} : { blackOwnedPercent: 100 }),
                departmentId: null, status: 'accepted', applicationStatus: 'accepted',
                submittedAt: ts(daysFromNow(-170 + index * 9)), acceptedAt: ts(acceptedAt), reviewedAt: ts(acceptedAt), reviewedBy: null,
                interventions: { required, completed }, requiredInterventions: [], complianceDocuments: [], ...swot,
                seededBy: 'emulators', createdAt: ts(daysFromNow(-170 + index * 9)), createdBy: null, updatedAt: FieldValue.serverTimestamp(), updatedBy: null,
            })
            const confirmedAt = acceptedAt.toISOString()
            put(`diagnosticPlans/${applicationId}`, {
                companyCode: code, participantId, applicationId, programId: programme.id,
                interventions: [
                    ...required.map((item) => ({ interventionId: item.interventionId, title: item.title, areaOfSupport: item.areaOfSupport, executionMode: 'single_session', steps: [] })),
                    // The demo incubator's plans also hold one item not yet assigned, so assigning support (by hand or
                    // through the agent) has something to do. It is never in `required` (those sit at even offsets).
                    ...(code === 'DEMO' || zw ? [titles[(index + 1) % titles.length]].map((item) => ({ interventionId: slug(item.title), title: item.title, areaOfSupport: item.area, executionMode: 'single_session', steps: [] })) : []),
                ],
                confirmed: true, status: 'Confirmed', confirmedAt,
                confirmedBy: {
                    operations: { name: people.operations.name, confirmedAt },
                    participant: { uid: login?.uid || null, name: sme.owner, email, signatureURL: signature.url, confirmedAt },
                },
                confirmedMeta: {
                    operations: { name: people.operations.name, confirmedAt },
                    participant: { uid: login?.uid || null, name: sme.owner, email, signatureURL: signature.url, confirmedAt },
                },
                seededBy: 'emulators', updatedAt: FieldValue.serverTimestamp(),
            })
            required.forEach((item, position) => {
                const bucket = buckets[position]
                const createdAt = daysFromNow(-120 + index * 5 + position * 3)
                const dueDate = bucket === 'overdue' ? daysFromNow(-6 - position) : bucket === 'completed' ? daysFromNow(-40 + position * 4) : daysFromNow(10 + position * 6)
                put(`assignedInterventions/${assignmentIds[position]}`, {
                    companyCode: code, groupId: null, participantId, businessName: sme.business, sector: sme.sector,
                    interventionDefinitionId: `${code}__${item.interventionId}`, interventionId: item.interventionId, interventionTitle: item.title,
                    subtitle: item.areaOfSupport, type: 'coaching', programId: programme.id, programName: programme.name,
                    implementationDate: ts(createdAt), dueDate: ts(dueDate), isRecurring: false,
                    assigneeType: 'consultant', assigneeUid: consultant.uid, assigneeId: consultant.uid, assigneeName: consultant.name, assigneeEmail: consultant.email,
                    ...STATES[bucket], areaOfSupport: item.areaOfSupport,
                    targetType: 'number', targetValue: 10, targetMetric: 'hours', targetActual: bucket === 'completed' ? 10 : Math.round(STATES[bucket].progress / 10),
                    timeSpent: 0, notes: '', ...(bucket === 'completed' ? { completedAt: ts(daysFromNow(-45 + position * 4)) } : {}),
                    seededBy: 'emulators', createdAt: ts(createdAt), createdBy: consultant.uid, updatedAt: FieldValue.serverTimestamp(), updatedBy: consultant.uid,
                })
            })
            const appointment = (id, startTime, status, extra) => put(`appointments/${id}`, {
                companyCode: code, assignedInterventionId: assignmentIds[0], interventionId: required[0].interventionId, interventionTitle: plan[0].title,
                participantId, participantName: sme.business, participantEmail: email, programId: programme.id, programName: programme.name,
                assigneeId: consultant.uid, assigneeEmail: consultant.email, assigneeName: consultant.name, meetingLink: null, location: 'Hub boardroom',
                meetingType: 'in_person', requiresSmeAcceptance: true, acceptanceBundle: 'intervention_and_appointment',
                startTime: ts(startTime), endTime: ts(new Date(startTime.getTime() + 3600000)), status,
                createdByUid: consultant.uid, createdByEmail: consultant.email, seededBy: 'emulators', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
                ...extra,
            })
            appointment(`${code.toLowerCase()}-appointment-${index + 1}-held`, daysFromNow(-12 - index, 10), 'completed', { attendance: { [email]: 'present' }, discussionSummary: 'Reviewed progress against the plan and agreed next steps.', completedAt: FieldValue.serverTimestamp() })
            // One appointment today (reception lists today and the next 7 days), the rest in the coming weeks.
            appointment(`${code.toLowerCase()}-appointment-${index + 1}-next`, index === 0 ? daysFromNow(0, 15) : daysFromNow(2 + index * 3, 11), index === 0 ? 'accepted' : 'pending', { attendance: {}, discussionSummary: '' })
            compliance.forEach((item, position) => {
                const state = (index + position) % 4
                put(`complianceDocuments/${applicationId}-${item.key}`, {
                    participantId, applicationId, programId: programme.id, companyCode: code, key: item.key, type: item.type,
                    currentStatus: ['valid', 'valid', 'pending', 'expired'][state], verificationStatus: ['verified', 'verified', 'unverified', 'verified'][state],
                    // A file on record for the Zimbabwean hub (emulator only, never opened on camera), so its documents show as uploaded.
                    issueDate: day(-300), expiryDate: state === 3 ? day(-10) : day(200), fileName: `${item.key}.pdf`, url: zw ? `http://127.0.0.1:9199/v0/b/demo-smartinc.appspot.com/o/seed%2F${item.key}.pdf?alt=media` : null,
                    seededBy: 'emulators', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
                })
            })
            if (login) {
                const profile = { participantName: sme.owner, email: login.email, phone, gender, province, city }
                put(`applicantProfiles/${login.uid}`, { uid: login.uid, ...profile, idNumber: zw ? '63-1234567-X-42' : 'TEST-ID-9000', seededBy: 'emulators', updatedAt: FieldValue.serverTimestamp() })
                put(`businessProfiles/${login.uid}`, {
                    ownerUid: login.uid, applicantProfileId: login.uid, businessName: sme.business, participantName: sme.owner, email: login.email, phone,
                    sector: sme.sector, natureOfBusiness: `${sme.sector} business`, yearsOfTrading: 4, businessAddress: place.address,
                    province, city, ownership: { youthOwnedPercent: 50, femaleOwnedPercent: gender === 'Female' ? 100 : 0, ...(zw ? {} : { blackOwnedPercent: 100 }) }, directors: [],
                    seededBy: 'emulators', updatedAt: FieldValue.serverTimestamp(),
                })
            }
        })

        company.pendingApplications.forEach((application, index) => {
            const programme = programmes[application.programme]
            put(`applications/${code.toLowerCase()}-pending-${index + 1}`, {
                businessName: application.business, participantName: application.owner, email: `${slug(application.owner)}@${slug(application.business)}.test`,
                phone: `${zw ? place.phone : '+2783'}${String(2000000 + index * 4111).slice(0, 7)}`, sector: application.sector, gender: application.gender || 'Female', province: application.province || place.province, city: application.city || place.city,
                stage: 'Startup', yearsOfTrading: 1, programId: programme.id, programName: programme.name, companyCode: code, departmentId: null,
                // A real application comes from a signed-up applicant; accepting it makes that account a participant.
                uid: `${code.toLowerCase()}-applicant-${index + 1}`, userId: `${code.toLowerCase()}-applicant-${index + 1}`, applicantProfileId: `${code.toLowerCase()}-applicant-${index + 1}`, participantId: null, status: 'pending', applicationStatus: 'pending',
                submittedAt: ts(daysFromNow(-2 - index)), interventions: { required: [], completed: [] }, requiredInterventions: [], swot: null,
                // What the applicant wrote, the AI review and the documents they uploaded, where the company defines them.
                motivation: application.motivation || null, challenges: application.challenges || null,
                ...(application.ai ? { aiScore: application.ai.score, aiRecommendation: application.ai.recommendation, aiJustification: application.ai.justification } : {}),
                complianceDocuments: (application.documents || []).map((type, documentIndex) => ({ type, url: `http://127.0.0.1:9199/v0/b/demo-smartinc.appspot.com/o/seed%2Fapplication-${index + 1}-${documentIndex + 1}.pdf?alt=media` })),
                seededBy: 'emulators', createdAt: ts(daysFromNow(-2 - index)), updatedAt: FieldValue.serverTimestamp(),
            })
        })

        if (people.operations) {
            put(`operationsTasks/${code.toLowerCase()}-task-1`, {
                companyCode: code, programId: Object.values(programmes)[0].id, title: 'Prepare the quarterly funder report', description: 'Collect intervention outcomes and SME growth figures.',
                status: 'in_progress', priority: 'high', dueAt: ts(daysFromNow(5)), startAt: ts(daysFromNow(-2)), assigneeIds: [people.operations.uid], archived: false,
                createdBy: director.uid, createdAt: ts(daysFromNow(-3)),
            })
            // The bell in the top bar, as the daily jobs fill it (deadlineDigest.ts, followUps.ts, agentWatches.ts),
            // so the in-app inbox is not empty when testing locally.
            const smeNames = company.smes.map((sme) => sme.business)
            const bell = [
                {
                    id: 'deadlines', type: 'intervention_deadlines', title: '1 overdue and 2 due soon interventions', counts: { overdue: 1, dueSoon: 2 },
                    body: `Business Plan Refresh (${smeNames[0]}): 3 days overdue\nMarketing Strategy Development (${smeNames[0]}): due in 2 days\nSales Pipeline Coaching (${smeNames[1]}): due in 4 days`,
                    link: '/operations/interventions/monitoring', ageHours: 2,
                },
                {
                    id: 'watch', type: 'agent_watch', title: `${smeNames[2]} has not accepted its support yet`,
                    body: 'Assigned 9 days ago. A reminder went out on WhatsApp yesterday.', ageHours: 20,
                },
                {
                    id: 'followups', type: 'intervention_follow_ups', title: '2 follow-ups due', counts: { overdue: 0 },
                    body: `Cash Flow & Budgeting Workshop (${smeNames[0]}): due this week\nBookkeeping Systems Setup (${smeNames[1]}): due this week`,
                    link: '/operations/interventions/monitoring', ageHours: 30,
                },
            ]
            for (const item of bell) {
                const { id, ageHours, ...rest } = item
                put(`staffNotifications/${people.operations.uid}_seed_${id}`, {
                    ...rest, recipientUid: people.operations.uid, companyCode: code, readAt: null,
                    createdAt: ts(new Date(Date.now() - ageHours * 3_600_000)), updatedAt: FieldValue.serverTimestamp(),
                })
            }
        }
        // A published LMS course for the first programme of the demo incubator, so its SMEs have something to learn from.
        const firstProgramme = Object.values(programmes)[0]
        if (code === 'DEMO' || zw) put(`courseTemplates/${code.toLowerCase()}-course-cashflow`, {
            title: 'Cash flow basics for small businesses',
            description: 'Know where your money goes each month, plan for the lean months and keep your books in order.',
            category: 'Financial Literacy', status: 'published', programId: firstProgramme.id, companyCode: code,
            lessons: [
                {
                    id: 'l1', title: 'What cash flow is, and why profit is not cash', aiReviewEnabled: true,
                    body: 'Cash flow is the money that actually comes into and goes out of your business in a month. A business can be profitable on paper and still run out of cash, because customers pay late while rent, salaries and suppliers are due now.\n\nThree habits keep cash flowing: invoice the day the work is done, follow up every unpaid invoice after 30 days, and keep at least one month of fixed costs in reserve.',
                    quiz: [
                        { id: 'q1', type: 'single', required: true, question: 'A business can make a profit and still run out of cash. Why?', options: ['Customers pay later than costs are due', 'Profit is always paid in cash', 'Tax is charged on cash'], correctOptions: ['Customers pay later than costs are due'] },
                    ],
                },
                {
                    id: 'l2', title: 'A simple monthly cash flow forecast',
                    body: 'List the money you expect in each month (sales you will actually be paid for) and the money going out (rent, salaries, stock, loan repayments). The difference is your net cash flow. Do it for the next three months and update it every month-end.',
                },
                {
                    id: 'l3', title: 'Keeping your books in order',
                    body: 'Record every sale and every expense, keep your bank statements, and reconcile them each month. Good books make funding applications, tax and your growth plan much easier.',
                },
            ],
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), createdBy: director.uid,
        })
        put(`kpis/${code.toLowerCase()}-kpi-completion`, {
            companyCode: code, name: 'Intervention completion rate', description: 'Share of assigned interventions completed.', kind: 'system', metric: 'completion_rate',
            interventionIds: [], rule: null, atLeast: null, unit: 'percent', direction: 'higher', cadence: 'quarter', target: 75,
            programTargets: Object.fromEntries(Object.values(programmes).map((programme) => [programme.id, 75])), manualActuals: {}, active: true,
            createdByUid: director.uid, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
        })
        await batch.commit()

        for (const sme of company.smes.filter((item) => item.login)) {
            const uid = `${code.toLowerCase()}-${sme.login}`
            const email = `${sme.login}@${company.domain}`
            await seedPerson({
                uid, email, name: sme.owner, role: 'incubatee', companyCode: code, companyName: company.name, signature,
                extra: { isApplicant: false, assignedProgramIds: [programmes[sme.programme].id] },
            })
            signIns.push({ email, role: 'incubatee', note: `${company.name}: ${sme.business}` })
        }
    }

    return { signIns, records }
}
