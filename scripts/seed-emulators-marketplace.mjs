// The marketplace side of the platform, for the LOCAL emulators only (never on live): the platform owner's
// workspace (QTX), where an SME that is not in any programme lands; Ronald Sibanda of Sibanda Solar in Gweru, one
// such independent SME; two published consultants and two AI agents he can find in the marketplace; and a
// business-plan agent assignment he can open. All fictional. Used by the Foundations film (video/record.mjs, r-*).
//
// Ronald's roadmap is cleared on every run, so "what's holding the business back?" can be asked afresh on camera
// and answered by the AI backend (ai-backend, /api/roadmap/generate).

const QTX = 'QTX'
const RONALD = 'qtx-ronald'

const CONSULTANTS = [
    {
        uid: 'qtx-consultant-chiedza',
        email: 'chiedza@consult.test',
        name: 'Chiedza Moyo',
        headline: 'Costing, pricing and cash flow for solar and trade businesses',
        bio: 'Chartered accountant in Gweru. Helps installers price every job properly, keep clean financial records and plan their cash.',
        specialties: ['Costing and pricing', 'Cash flow', 'Financial records', 'Solar installation businesses'],
        services: [
            { id: 'fin', areaOfSupport: 'Financial Management', interventionExamples: ['Cost and price every installation', 'Quotes and job costing', 'Monthly cash flow forecast', 'Bookkeeping and financial records'], deliveryMode: 'hybrid', rate: 80 },
            { id: 'loan', areaOfSupport: 'Access to Finance', interventionExamples: ['Business plan for an equipment loan', 'Loan application pack'], deliveryMode: 'hybrid', rate: 90 },
        ],
        experienceYears: 12,
    },
    {
        uid: 'qtx-consultant-tendai',
        email: 'tendai@consult.test',
        name: 'Tendai Mlambo',
        headline: 'Marketing and sales for trades in the Midlands',
        bio: 'Helps installers and contractors in Gweru win commercial customers and build a steady sales pipeline.',
        specialties: ['Solar and energy marketing', 'Commercial customers', 'Sales pipeline'],
        services: [
            { id: 'mkt', areaOfSupport: 'Marketing & Sales', interventionExamples: ['Win commercial customers', 'Sales pipeline coaching', 'Marketing plan and pricing strategy'], deliveryMode: 'in_person', rate: 70 },
        ],
        experienceYears: 9,
    },
]

const AGENTS = {
    'business-plan': {
        name: 'Business Plan Agent',
        description: 'Guides an SME through a structured business or growth plan, for a loan or an investor, and produces an editable Word document.',
        implementationKey: 'business-plan',
        workspacePath: '/incubatee/business-plan',
        provider: 'smart-incubation',
        executionMode: 'internal',
        capabilities: ['Business plan drafting', 'Growth planning', 'Loan applications', 'Word document generation'],
        supportsAssignment: true,
        supportsVoice: false,
        supportsDocuments: true,
        billable: false,
        status: 'active',
    },
    'compliance-navigator': {
        name: 'Compliance Navigator',
        description: 'Builds a checklist for ZIMRA tax clearance, trading licences and installer registration, and tracks each document.',
        implementationKey: 'business-plan',
        provider: 'smart-incubation',
        executionMode: 'internal',
        capabilities: ['Tax clearance checklist', 'Licence renewals', 'Compliance documents', 'Document tracking'],
        supportsAssignment: true,
        status: 'active',
    },
}

export const seedMarketplace = async ({ db, FieldValue, seedPerson, ownerName }) => {
    const now = FieldValue.serverTimestamp()
    await db.doc(`companies/${QTX}`).set({
        companyCode: QTX, name: ownerName, companyName: ownerName, isPlatformOwner: true, status: 'active',
        smeOnboardingModel: 'self_application', country: 'ZW', currency: 'USD', subscription: { tier: 'premium', addOns: [] },
        seededBy: 'emulators', updatedAt: now,
    }, { merge: true })

    // Ronald: past onboarding, chose consultants and agents rather than a programme, profile complete.
    await seedPerson({
        uid: RONALD, email: 'ronald@sibanda-solar.test', name: 'Ronald Sibanda', role: 'incubatee', companyCode: QTX, companyName: ownerName,
        extra: {
            isApplicant: true,
            smeOnboardingComplete: true,
            smeOnboarding: { hasCompany: false, companyCode: QTX, companyName: ownerName, selectedProgramId: null, wantsSpecificProgram: false, path: 'marketplace', viaProgramLink: false, completedAt: now },
            consultingBudget: 3000,
            roadmapSuggestions: FieldValue.delete(),
        },
    })
    await db.doc(`applicantProfiles/${RONALD}`).set({
        uid: RONALD, participantName: 'Ronald Sibanda', email: 'ronald@sibanda-solar.test', phone: '+263 77 000 0000', gender: 'Male',
        province: 'Midlands', city: 'Gweru', idNumber: '08-000000-X-08', seededBy: 'emulators', updatedAt: now,
    }, { merge: true })
    await db.doc(`businessProfiles/${RONALD}`).set({
        ownerUid: RONALD, applicantProfileId: RONALD, businessName: 'Sibanda Solar', participantName: 'Ronald Sibanda', email: 'ronald@sibanda-solar.test',
        phone: '+263 77 000 0000', sector: 'Renewable Energy', natureOfBusiness: 'Solar PV installation for homes and small businesses', yearsOfTrading: 3,
        businessAddress: 'Main Street, Gweru', province: 'Midlands', city: 'Gweru', seededBy: 'emulators', updatedAt: now,
    }, { merge: true })

    for (const consultant of CONSULTANTS) {
        await seedPerson({ uid: consultant.uid, email: consultant.email, name: consultant.name, role: 'consultant', companyCode: QTX, companyName: ownerName })
        const { uid, email, ...profile } = consultant
        await db.doc(`consultantProfiles/${uid}`).set({
            uid, email, ...profile, status: 'published', acceptingClients: true, verificationStatus: 'verified', currency: 'USD',
            country: 'Zimbabwe', province: 'Midlands', operatingLocation: 'Gweru', seededBy: 'emulators', updatedAt: now,
        }, { merge: true })
    }
    for (const [id, agent] of Object.entries(AGENTS)) {
        await db.doc(`agents/${id}`).set({ ...agent, seededBy: 'emulators', updatedAt: now }, { merge: true })
    }

    // Requests from earlier runs go, so the marketplace starts clean.
    const old = await db.collection('connectionRequests').where('smeUid', '==', RONALD).get()
    await Promise.all(old.docs.map((doc) => doc.ref.delete()))

    // A business-plan agent he can open at /incubatee/business-plan?assignmentId=qtx-ronald-bizplan, starting afresh each run.
    await db.doc('agentWorkRuns/qtx-ronald-bizplan').delete()
    await db.doc('assignedInterventions/qtx-ronald-bizplan').set({
        companyCode: QTX, participantId: RONALD, businessName: 'Sibanda Solar', programId: null,
        interventionId: 'business-plan-equipment-loan', interventionTitle: 'Business plan for an equipment loan', areaOfSupport: 'Access to Finance',
        agentId: 'business-plan', assigneeId: 'business-plan', assigneeName: 'Business Plan Agent', assigneeType: 'agent', deliveryActorType: 'agent', deliveryStrategy: 'agent_only',
        status: 'in-progress', assigneeStatus: 'accepted', participantStatus: 'accepted', assigneeCompletionStatus: 'pending', participantCompletionStatus: 'pending',
        progress: 0, executionMode: 'single_session', seededBy: 'emulators', createdAt: now, updatedAt: now,
    })

    return {
        signIns: [
            { email: 'ronald@sibanda-solar.test', role: 'incubatee', note: 'Independent SME (marketplace and agents): Sibanda Solar, Gweru' },
            ...CONSULTANTS.map((consultant) => ({ email: consultant.email, role: 'consultant', note: `Marketplace consultant: ${consultant.name}` })),
        ],
    }
}
