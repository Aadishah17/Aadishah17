// Order also determines keyboard navigation and the order of badges in the README.
const collab = "CollabLearn/blob/main/";
const print = "CloudPrint/blob/main/";
const portfolio = "Aadi-Portfolio/blob/main/src/";

export const tools = [
  {
    id: "swiftui", icon: "swift", name: "SwiftUI", group: "Mobile",
    description: "In Kompass, I draw the route on a map and update it as the phone moves, even when there’s no signal.",
    project: "Kompass", path: "kompass/blob/main/kompass-main/kompass.swiftpm/App/ContentView.swift",
  },
  {
    id: "xcode", name: "Xcode", group: "Mobile",
    description: "In ALIVE, I set up the iPhone app and its extension so a focus timer can keep counting down on the Lock Screen.",
    project: "ALIVE", path: "alive/blob/master/alive.xcodeproj/project.pbxproj",
  },
  {
    id: "kotlin", name: "Kotlin", group: "Mobile",
    description: "CollabLearn’s Android dashboard greets the signed-in learner and opens the study planner in one tap.",
    project: "CollabLearn", path: collab + "android/app/src/main/java/com/collablearn/app/DashboardActivity.kt",
  },
  {
    id: "java", name: "Java", group: "Mobile",
    description: "I matched the Java and Kotlin bytecode targets in CollabLearn’s Android build so both compile for the same JVM.",
    project: "CollabLearn", path: collab + "android/app/build.gradle",
  },
  {
    id: "javascript", name: "JavaScript", group: "Web",
    description: "On my portfolio, hovering over a logo reveals its name. On a phone, a tap pins the label until you tap away.",
    project: "my portfolio", path: portfolio + "components/Frameworks.jsx",
  },
  {
    id: "typescript", name: "TypeScript", group: "Web",
    description: "Shiftline checks who can cover each shift and repairs gaps without rebuilding the entire month’s roster.",
    project: "Shiftline", path: "smart-roster-management/blob/main/src/domain/scheduler.ts",
  },
  {
    id: "react", name: "React", group: "Web",
    description: "I use one React component to show a project’s implementation steps, source links and benchmark details in my portfolio.",
    project: "my portfolio", path: portfolio + "components/ProjectDetails.jsx",
  },
  {
    id: "tailwindcss", name: "Tailwind CSS", group: "Web",
    description: "I use responsive utilities to change the spacing, type and project layouts as my portfolio moves from phone to desktop.",
    project: "my portfolio", path: portfolio + "index.css",
  },
  {
    id: "nodejs", name: "Node.js", group: "Backend & data",
    description: "If the AI provider is offline, CollabLearn’s API builds a study plan from rules so the learner can still get started.",
    project: "CollabLearn", path: collab + "server/src/controllers/aiController.js",
  },
  {
    id: "dotnet", name: ".NET", group: "Backend & data",
    description: "CloudPrint’s background worker picks up queued jobs, logs failures and keeps polling for the next print request.",
    project: "CloudPrint", path: print + "src/CloudPrint.Worker/PrintWorker.cs",
  },
  {
    id: "postgresql", name: "PostgreSQL", group: "Backend & data",
    description: "CloudPrint saves each job in PostgreSQL before sending a message. The worker can find the job even if delivery fails.",
    project: "CloudPrint", path: print + "src/CloudPrint.Infrastructure/CloudPrintService.cs",
  },
  {
    id: "mongodb", name: "MongoDB", group: "Backend & data",
    description: "CollabLearn stores each learner’s plan and completed steps together so they can pick up where they left off.",
    project: "CollabLearn", path: collab + "server/src/models/LearningPlan.js",
  },
  {
    id: "redis", name: "Redis", group: "Backend & data",
    description: "CloudPrint checks Redis for a printer’s details before asking PostgreSQL to look them up again.",
    project: "CloudPrint", path: print + "src/CloudPrint.Infrastructure/CloudPrintService.cs",
  },
  {
    id: "cplusplus", name: "C++", group: "Systems & tools",
    description: "In CUDADL, a C++ object owns each GPU buffer and releases it when the object goes out of scope.",
    project: "CUDADL", path: "cuda/blob/main/include/cuda_dl/core/device_buffer.cuh",
  },
  {
    id: "cuda", icon: "nvidia", name: "CUDA", group: "Systems & tools",
    description: "I wrote a matrix multiplication kernel that splits the work into tiles for NVIDIA Tensor Cores.",
    project: "CUDADL", path: "cuda/blob/main/include/cuda_dl/ops/wmma_gemm.cuh",
  },
  {
    id: "python", name: "Python", group: "Systems & tools",
    description: "GateCheck reads text from a shipping label and compares it with the expected item on a purchase order.",
    project: "GateCheck", path: "GateCheck/blob/main/agent.py",
  },
  {
    id: "docker", name: "Docker", group: "Systems & tools",
    description: "I use Docker Compose to run the CloudPrint API, worker, printer simulator, database and cache together locally.",
    project: "CloudPrint", path: print + "docker-compose.yml",
  },
  {
    id: "git", name: "Git", group: "Systems & tools",
    description: "The Git history for this profile shows how the contribution chart evolved, including the daily artwork updates.",
    project: "this profile", path: "Aadishah17/commits/main/",
  },
];
