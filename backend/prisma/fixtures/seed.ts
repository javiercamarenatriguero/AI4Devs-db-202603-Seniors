import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // ============================================================================
  // SEED: Company
  // ============================================================================
  console.log('Seeding companies...');

  const techCorp = await prisma.company.upsert({
    where: { name: 'TechCorp Inc.' },
    update: {},
    create: {
      name: 'TechCorp Inc.',
    },
  });

  const innovateLabs = await prisma.company.upsert({
    where: { name: 'Innovate Labs' },
    update: {},
    create: {
      name: 'Innovate Labs',
    },
  });

  console.log(`Created companies: ${techCorp.name}, ${innovateLabs.name}`);

  // ============================================================================
  // SEED: Employee (Recruiters, HR, Hiring Managers)
  // ============================================================================
  console.log('Seeding employees...');

  const recruiter1 = await prisma.employee.upsert({
    where: { companyId_email: { companyId: techCorp.id, email: 'alice.recruiter@techcorp.com' } },
    update: {},
    create: {
      companyId: techCorp.id,
      name: 'Alice Johnson',
      email: 'alice.recruiter@techcorp.com',
      role: 'RECRUITER',
      isActive: true,
    },
  });

  const hr1 = await prisma.employee.upsert({
    where: { companyId_email: { companyId: techCorp.id, email: 'bob.hr@techcorp.com' } },
    update: {},
    create: {
      companyId: techCorp.id,
      name: 'Bob Smith',
      email: 'bob.hr@techcorp.com',
      role: 'HR',
      isActive: true,
    },
  });

  const hiringManager1 = await prisma.employee.upsert({
    where: { companyId_email: { companyId: techCorp.id, email: 'charlie.manager@techcorp.com' } },
    update: {},
    create: {
      companyId: techCorp.id,
      name: 'Charlie Davis',
      email: 'charlie.manager@techcorp.com',
      role: 'HIRING_MANAGER',
      isActive: true,
    },
  });

  const recruiter2 = await prisma.employee.upsert({
    where: { companyId_email: { companyId: innovateLabs.id, email: 'diana.recruiter@innovate.com' } },
    update: {},
    create: {
      companyId: innovateLabs.id,
      name: 'Diana Prince',
      email: 'diana.recruiter@innovate.com',
      role: 'RECRUITER',
      isActive: true,
    },
  });

  console.log(`Created employees: ${recruiter1.name}, ${hr1.name}, ${hiringManager1.name}, ${recruiter2.name}`);

  // ============================================================================
  // SEED: InterviewType (Already seeded in migration, but upsert for idempotency)
  // ============================================================================
  console.log('Verifying interview types...');

  const phoneScreen = await prisma.interviewType.upsert({
    where: { name: 'PHONE_SCREEN' },
    update: {},
    create: {
      name: 'PHONE_SCREEN',
      description: 'Initial phone screening with recruiter',
    },
  });

  const technical = await prisma.interviewType.upsert({
    where: { name: 'TECHNICAL' },
    update: {},
    create: {
      name: 'TECHNICAL',
      description: 'Technical skills assessment',
    },
  });

  const behavioral = await prisma.interviewType.upsert({
    where: { name: 'BEHAVIORAL' },
    update: {},
    create: {
      name: 'BEHAVIORAL',
      description: 'Behavioral and cultural fit interview',
    },
  });

  const finalRound = await prisma.interviewType.upsert({
    where: { name: 'FINAL' },
    update: {},
    create: {
      name: 'FINAL',
      description: 'Final round with hiring manager',
    },
  });

  const offer = await prisma.interviewType.upsert({
    where: { name: 'OFFER' },
    update: {},
    create: {
      name: 'OFFER',
      description: 'Offer discussion',
    },
  });

  console.log('Interview types verified');

  // ============================================================================
  // SEED: InterviewFlow (Already seeded in migration, but create custom one)
  // ============================================================================
  console.log('Seeding interview flows...');

  const defaultFlow = await prisma.interviewFlow.findFirst({
    where: { description: 'Default Interview Flow' },
  });

  let flowId = defaultFlow?.id;

  if (!flowId) {
    const newFlow = await prisma.interviewFlow.create({
      data: {
        description: 'Default Interview Flow',
        totalSteps: 4,
      },
    });
    flowId = newFlow.id;
  }

  // Create a custom engineering-specific flow
  const engineeringFlow = await prisma.interviewFlow.upsert({
    where: { id: -1 }, // Upsert by fake id to create new
    update: {},
    create: {
      description: 'Engineering Hiring Flow',
      totalSteps: 5,
    },
  }).catch(() =>
    prisma.interviewFlow.findFirst({
      where: { description: 'Engineering Hiring Flow' },
    })
  );

  console.log(`Interview flows ready: Default (id=${flowId}), Engineering (id=${engineeringFlow?.id})`);

  // ============================================================================
  // SEED: InterviewStep (Already seeded in migration for default flow)
  // ============================================================================
  console.log('Verifying interview steps...');

  const stepsCount = await prisma.interviewStep.count({
    where: { interviewFlowId: flowId },
  });

  console.log(`Interview steps verified: ${stepsCount} steps in default flow`);

  // ============================================================================
  // SEED: Position (Job Openings)
  // ============================================================================
  console.log('Seeding positions...');

  const seniorEngineer = await prisma.position.upsert({
    where: { id: -1 }, // Fake unique field, will create new
    update: {},
    create: {
      companyId: techCorp.id,
      interviewFlowId: flowId || undefined,
      title: 'Senior Software Engineer',
      description: 'Lead backend development team',
      status: 'OPEN',
      isVisible: true,
      location: 'San Francisco, CA',
      jobDescription: 'We are looking for an experienced Senior Software Engineer to lead our backend infrastructure team.',
      requirements: '5+ years of experience with Go, Rust, or Python; Experience with distributed systems; AWS or GCP certification preferred',
      responsibilities: 'Design and implement scalable backend services; Mentor junior engineers; Lead code reviews',
      salaryMin: 150000,
      salaryMax: 200000,
      employmentType: 'FULL_TIME',
      benefits: 'Health insurance, 401k, flexible hours, remote-friendly',
      companyDescription: 'TechCorp is a leading AI/ML infrastructure company founded in 2015.',
      applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      contactInfo: 'careers@techcorp.com',
    },
  }).catch(() =>
    prisma.position.create({
      data: {
        companyId: techCorp.id,
        interviewFlowId: flowId || undefined,
        title: 'Senior Software Engineer',
        description: 'Lead backend development team',
        status: 'OPEN',
        isVisible: true,
        location: 'San Francisco, CA',
        jobDescription: 'We are looking for an experienced Senior Software Engineer to lead our backend infrastructure team.',
        requirements: '5+ years of experience with Go, Rust, or Python; Experience with distributed systems; AWS or GCP certification preferred',
        responsibilities: 'Design and implement scalable backend services; Mentor junior engineers; Lead code reviews',
        salaryMin: 150000,
        salaryMax: 200000,
        employmentType: 'FULL_TIME',
        benefits: 'Health insurance, 401k, flexible hours, remote-friendly',
        companyDescription: 'TechCorp is a leading AI/ML infrastructure company founded in 2015.',
        applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        contactInfo: 'careers@techcorp.com',
      },
    })
  );

  const productManager = await prisma.position.create({
    data: {
      companyId: innovateLabs.id,
      interviewFlowId: flowId || undefined,
      title: 'Product Manager',
      description: 'Lead product strategy for AI/ML platform',
      status: 'OPEN',
      isVisible: true,
      location: 'New York, NY',
      jobDescription: 'Join our fast-growing product team to shape the future of AI infrastructure.',
      requirements: '3+ years PM experience; B2B SaaS background; Strong technical aptitude',
      responsibilities: 'Define product roadmap; Work with engineering and design; Manage stakeholder relationships',
      salaryMin: 120000,
      salaryMax: 160000,
      employmentType: 'FULL_TIME',
      benefits: 'Stock options, health insurance, learning budget',
      companyDescription: 'Innovate Labs is pushing the boundaries of AI/ML technology.',
      applicationDeadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      contactInfo: 'jobs@innovatelabs.com',
    },
  });

  const closedPosition = await prisma.position.create({
    data: {
      companyId: techCorp.id,
      title: 'Junior Data Analyst',
      description: 'Assist with data analysis and reporting',
      status: 'CLOSED',
      isVisible: false,
      location: 'Remote',
      requirementsjobDescription: 'This position has been filled.',
      salaryMin: 60000,
      salaryMax: 80000,
      employmentType: 'FULL_TIME',
    },
  }).catch(() =>
    prisma.position.findFirst({
      where: { title: 'Junior Data Analyst' },
    })
  );

  console.log(`Created positions: ${seniorEngineer.title}, ${productManager.title}`);

  // ============================================================================
  // SEED: Candidate (MVP - already exists, but create more for testing)
  // ============================================================================
  console.log('Verifying candidates...');

  const candidate1 = await prisma.candidate.upsert({
    where: { email: 'john.doe@example.com' },
    update: {},
    create: {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '555-0101',
      address: '123 Main St, San Francisco, CA',
    },
  });

  const candidate2 = await prisma.candidate.upsert({
    where: { email: 'jane.smith@example.com' },
    update: {},
    create: {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: '555-0102',
      address: '456 Oak Ave, New York, NY',
    },
  });

  const candidate3 = await prisma.candidate.upsert({
    where: { email: 'bob.wilson@example.com' },
    update: {},
    create: {
      firstName: 'Bob',
      lastName: 'Wilson',
      email: 'bob.wilson@example.com',
      phone: '555-0103',
      address: '789 Pine Rd, Boston, MA',
    },
  });

  console.log(`Candidates verified: ${candidate1.firstName}, ${candidate2.firstName}, ${candidate3.firstName}`);

  // ============================================================================
  // SEED: Education (MVP)
  // ============================================================================
  console.log('Seeding education...');

  await prisma.education.upsert({
    where: { id: -1 },
    update: {},
    create: {
      candidateId: candidate1.id,
      institution: 'UC Berkeley',
      title: 'Bachelor of Science in Computer Science',
      startDate: new Date('2015-09-01'),
      endDate: new Date('2019-05-31'),
    },
  }).catch(() =>
    prisma.education.create({
      data: {
        candidateId: candidate1.id,
        institution: 'UC Berkeley',
        title: 'Bachelor of Science in Computer Science',
        startDate: new Date('2015-09-01'),
        endDate: new Date('2019-05-31'),
      },
    })
  );

  console.log('Education seeded');

  // ============================================================================
  // SEED: WorkExperience (MVP)
  // ============================================================================
  console.log('Seeding work experience...');

  await prisma.workExperience.upsert({
    where: { id: -1 },
    update: {},
    create: {
      candidateId: candidate1.id,
      company: 'TechCorp Inc.',
      position: 'Backend Engineer',
      description: 'Built distributed systems for data processing',
      startDate: new Date('2019-07-01'),
      endDate: new Date('2023-05-31'),
    },
  }).catch(() =>
    prisma.workExperience.create({
      data: {
        candidateId: candidate1.id,
        company: 'TechCorp Inc.',
        position: 'Backend Engineer',
        description: 'Built distributed systems for data processing',
        startDate: new Date('2019-07-01'),
        endDate: new Date('2023-05-31'),
      },
    })
  );

  console.log('Work experience seeded');

  // ============================================================================
  // SEED: Resume (MVP)
  // ============================================================================
  console.log('Seeding resumes...');

  await prisma.resume.upsert({
    where: { id: -1 },
    update: {},
    create: {
      candidateId: candidate1.id,
      filePath: '/uploads/resumes/john_doe_2024.pdf',
      fileType: 'pdf',
      uploadDate: new Date('2024-01-15'),
    },
  }).catch(() =>
    prisma.resume.create({
      data: {
        candidateId: candidate1.id,
        filePath: '/uploads/resumes/john_doe_2024.pdf',
        fileType: 'pdf',
        uploadDate: new Date('2024-01-15'),
      },
    })
  );

  console.log('Resumes seeded');

  // ============================================================================
  // SEED: Application
  // ============================================================================
  console.log('Seeding applications...');

  const app1 = await prisma.application.upsert({
    where: { positionId_candidateId: { positionId: seniorEngineer.id, candidateId: candidate1.id } },
    update: {},
    create: {
      positionId: seniorEngineer.id,
      candidateId: candidate1.id,
      applicationDate: new Date('2024-03-01'),
      status: 'INTERVIEWING',
      notes: 'Strong backend experience, passed phone screen',
    },
  });

  const app2 = await prisma.application.upsert({
    where: { positionId_candidateId: { positionId: productManager.id, candidateId: candidate2.id } },
    update: {},
    create: {
      positionId: productManager.id,
      candidateId: candidate2.id,
      applicationDate: new Date('2024-03-05'),
      status: 'SCREENING',
      notes: 'PM background from Series A startup',
    },
  }).catch(() =>
    prisma.application.create({
      data: {
        positionId: productManager.id,
        candidateId: candidate2.id,
        applicationDate: new Date('2024-03-05'),
        status: 'SCREENING',
        notes: 'PM background from Series A startup',
      },
    })
  );

  const app3 = await prisma.application.create({
    data: {
      positionId: seniorEngineer.id,
      candidateId: candidate2.id,
      applicationDate: new Date('2024-03-10'),
      status: 'APPLIED',
      notes: 'Referral from Alice Johnson',
    },
  });

  console.log(`Created applications: App1=${app1.id}, App2=${app2.id}, App3=${app3.id}`);

  // ============================================================================
  // SEED: Interview
  // ============================================================================
  console.log('Seeding interviews...');

  // Get the first interview step from the default flow
  const firstStep = await prisma.interviewStep.findFirst({
    where: { interviewFlowId: flowId },
    orderBy: { orderIndex: 'asc' },
  });

  const secondStep = await prisma.interviewStep.findFirst({
    where: { interviewFlowId: flowId },
    orderBy: { orderIndex: 'asc' },
    skip: 1,
  });

  if (firstStep) {
    const interview1 = await prisma.interview.upsert({
      where: { id: -1 },
      update: {},
      create: {
        applicationId: app1.id,
        interviewStepId: firstStep.id,
        employeeId: recruiter1.id,
        interviewDate: new Date('2024-03-12'),
        result: 'PASS',
        score: 85,
        notes: 'Excellent communication skills, strong technical background',
      },
    }).catch(() =>
      prisma.interview.create({
        data: {
          applicationId: app1.id,
          interviewStepId: firstStep.id,
          employeeId: recruiter1.id,
          interviewDate: new Date('2024-03-12'),
          result: 'PASS',
          score: 85,
          notes: 'Excellent communication skills, strong technical background',
        },
      })
    );

    console.log('First interview seeded');
  }

  if (secondStep) {
    const interview2 = await prisma.interview.create({
      data: {
        applicationId: app1.id,
        interviewStepId: secondStep.id,
        employeeId: hiringManager1.id,
        interviewDate: new Date('2024-03-15'),
        result: 'PENDING',
        notes: 'Technical round scheduled, waiting for completion',
      },
    });

    console.log('Second interview seeded');
  }

  console.log('Seed completed successfully!');
  console.log('\n=== SUMMARY ===');
  console.log(`Companies: ${techCorp.name}, ${innovateLabs.name}`);
  console.log(`Employees: 4 (2 recruiters, 1 HR, 1 hiring manager)`);
  console.log(`Candidates: 3`);
  console.log(`Positions: ${seniorEngineer.title}, ${productManager.title}`);
  console.log(`Applications: 3`);
  console.log(`Interviews: 2`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
