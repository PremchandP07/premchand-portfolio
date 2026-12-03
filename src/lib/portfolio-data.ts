export const contact = {
  email: 'premchandp.cse@gmail.com',
  phone: '+91 96775 09465',
  location: 'Walajabad, Kanchipuram, Tamil Nadu, India',
  resumeUrl: '/api/resume' as string | null,
  resumeFilename: 'Premchand_Resume.pdf',
  resumeDriveFileId: '1uxDytDyo_1KYgQaonUIK576l0ZvyCb3q',
  resumeDriveDownloadUrl: 'https://drive.google.com/uc?export=download&id=1uxDytDyo_1KYgQaonUIK576l0ZvyCb3q',
  githubUrl: 'https://github.com/PremchandP07',
  linkedinUrl: 'https://www.linkedin.com/in/premchandp07',
};

export const skillGroups = [
  { title: 'Cloud & infrastructure', icon: 'cloud', skills: ['AWS EC2', 'S3', 'IAM', 'RDS', 'VPC', 'Load Balancer', 'Auto Scaling', 'CloudFormation — Basics'] },
  { title: 'CI/CD & version control', icon: 'git', skills: ['Jenkins', 'Git', 'GitHub', 'CI/CD Pipelines', 'Pipeline Failure Troubleshooting'] },
  { title: 'Containers & orchestration', icon: 'box', skills: ['Docker', 'Docker Hub', 'Kubernetes', 'Minikube', 'kubectl', 'YAML Manifests'] },
  { title: 'Monitoring & observability', icon: 'activity', skills: ['Prometheus', 'Grafana', 'Log Analysis', 'Alert Troubleshooting'] },
  { title: 'Operating systems & scripting', icon: 'terminal', skills: ['Linux', 'Ubuntu', 'CentOS', 'Bash', 'Python'] },
  { title: 'Networking & security', icon: 'shield', skills: ['DNS', 'TCP/IP', 'Subnets', 'VPC', 'Security Groups', 'Load Balancing', 'IAM Least Privilege', 'SSH'] },
  { title: 'Application deployment', icon: 'server', skills: ['Apache Tomcat', 'Java Web Applications'] },
  { title: 'Databases', icon: 'database', skills: ['MySQL', 'PostgreSQL', 'Redis'] },
  { title: 'Support & documentation', icon: 'file', skills: ['L2 Support Fundamentals', 'Incident Management', 'Root Cause Analysis', 'SOPs', 'Runbooks'] },
];

export const experiences = [
  { company: 'InternStudio (iStudio)', role: 'DevOps Intern', date: 'JUN — JUL 2026', points: ['Configured Jenkins CI/CD pipelines to automate build and deployment of Java web applications, and resolved pipeline and deployment failures.', 'Deployed and configured Java applications on Apache Tomcat in Linux environments using Docker for containerization.', 'Integrated GitHub, Jenkins, Docker, Linux and Tomcat into an automated build, deployment and release workflow.', 'Documented the deployment workflow as step-by-step SOPs for repeatable releases.'], tags: ['Jenkins', 'Docker', 'Linux', 'Tomcat'] },
  { company: 'CoreXTech IT Services Pvt. Ltd.', role: 'Cloud Engineer Intern', date: 'AUG — OCT 2025', points: ['Managed AWS infrastructure including EC2, S3, IAM and VPC configurations for cloud-based environments.', 'Implemented IAM policies, SSH access controls, Security Groups, load balancing and auto-scaling to support secure, highly available environments.', 'Supported backup strategies, disaster recovery planning and cloud cost optimization activities.', 'Troubleshot instance, networking and access issues, and collaborated with DevOps teams to improve infrastructure reliability and deployment efficiency.'], tags: ['AWS', 'IAM', 'VPC', 'EC2'] },
  { company: 'Navodita Infotech', role: 'AWS Cloud Intern', date: 'JAN — FEB 2025', points: ['Worked with AWS EC2, S3, IAM and RDS to build practical knowledge of cloud architecture, deployment and security.', 'Configured Security Groups, IAM roles, storage, compute and networking components.', 'Deployed and managed EC2 instances.'], tags: ['AWS', 'EC2', 'S3', 'RDS'] },
];

export const projects = [
  { id: '01', title: 'Code to cloud.', fullTitle: 'CI/CD Pipeline with Docker Deployment & Monitoring', category: 'AUTOMATION / CLOUD INFRASTRUCTURE', tech: ['Jenkins', 'Docker', 'AWS EC2', 'Prometheus', 'Grafana', 'GitHub'], nodes: ['GitHub', 'Jenkins', 'Docker', 'AWS EC2', 'Monitor'], contributions: ['Built an end-to-end CI/CD pipeline using GitHub, Jenkins, Docker and AWS EC2 for automated Java application deployment.', 'Containerized the application with Docker and managed images through Docker Hub.', 'Configured Prometheus and Grafana for infrastructure monitoring and real-time performance dashboards.'] },
  { id: '02', title: 'Orchestrated to scale.', fullTitle: 'Kubernetes-Based Voting Application', category: 'CONTAINERS / MICROSERVICES', tech: ['Kubernetes', 'Docker', 'Minikube', 'YAML', 'Redis', 'PostgreSQL', 'kubectl'], nodes: ['Voting', 'Redis', 'Worker', 'PostgreSQL', 'Result'], contributions: ['Deployed a microservices voting application consisting of Voting, Result, Worker, Redis and PostgreSQL services on a Minikube cluster using YAML manifests.', 'Configured ClusterIP and NodePort services for internal communication and external access.', 'Performed root cause analysis on ImagePullBackOff, pod restart and service connectivity issues using kubectl describe and logs.', 'Documented fixes in a troubleshooting runbook.'] },
  { id: '03', title: 'Built. Shipped. Repeat.', fullTitle: 'Java Web App Deployment using Jenkins & Tomcat', category: 'APPLICATION DELIVERY / CI/CD', tech: ['Java', 'Git', 'GitHub', 'Jenkins', 'Docker', 'Linux', 'Tomcat'], nodes: ['Git', 'Jenkins', 'Build', 'Docker', 'Tomcat'], contributions: ['Developed a Java web application and configured a Jenkins pipeline to automate build and deployment on Linux using Docker and Apache Tomcat.', 'Wrote an SOP covering setup, deployment steps, verification and rollback for the pipeline.'] },
];

export const pipeline = [
  { name: 'GitHub', stage: 'CODE', detail: 'Version-controlled source code starts the delivery workflow. Changes are tracked in Git and connected to Jenkins.', project: 'All three projects' },
  { name: 'Jenkins', stage: 'TRIGGER', detail: 'Jenkins coordinates the automated build and deployment workflow from the source repository.', project: 'CI/CD Pipeline · Java Web App' },
  { name: 'Build', stage: 'BUILD', detail: 'Application source becomes a deployable artifact, ready for verification and containerization.', project: 'CI/CD Pipeline · Java Web App' },
  { name: 'Test', stage: 'TEST', detail: 'A verification stage checks the application before release. This is an illustrative delivery step, not a claim of a specific testing implementation.', project: 'Illustrative workflow stage' },
  { name: 'Docker', stage: 'CONTAINERIZE', detail: 'The application is packaged into a repeatable container image with its runtime dependencies.', project: 'All three projects' },
  { name: 'Docker Hub', stage: 'PUBLISH', detail: 'Container images are stored in Docker Hub so they can be retrieved by deployment environments.', project: 'CI/CD Pipeline' },
  { name: 'AWS EC2', stage: 'DEPLOY', detail: 'The containerized application is deployed to an AWS EC2 environment.', project: 'CI/CD Pipeline' },
  { name: 'Tomcat', stage: 'SERVE', detail: 'Apache Tomcat serves the Java web application in the Linux deployment environment.', project: 'Java Web App' },
  { name: 'Prometheus', stage: 'COLLECT', detail: 'Prometheus collects infrastructure signals for monitoring and alert troubleshooting.', project: 'CI/CD Pipeline' },
  { name: 'Grafana', stage: 'MONITOR', detail: 'Grafana visualizes the collected monitoring signals in performance dashboards.', project: 'CI/CD Pipeline' },
];

export const certifications = [
  ['AWS Cloud Practitioner Essentials', 'AWS Training & Certification'],
  ['AWS CloudFormation', 'GUVI · Certificate of Completion'],
  ['EMC DevOps Course', 'Certificate of Completion'],
  ['Cloud Engineer Internship', 'CoreXTech IT Services'],
  ['AWS Cloud Internship', 'Navodita Infotech'],
  ['DevOps Internship', 'InternStudio'],
];

export function createContactHref(values: { name: string; email: string; subject: string; message: string }) {
  return `mailto:${contact.email}?subject=${encodeURIComponent(values.subject)}&body=${encodeURIComponent(`${values.message}\n\nFrom: ${values.name}\nEmail: ${values.email}`)}`;
}