# F26-TeamB
## Team Name: BlackBox
## Team Members:
 - [Er3te](https://github.com/Er3te), *PM / Designer*
 - [Henry Koch](https://github.com/hkniner), *Co-PM / Developer*
 - [Jaron](https://github.com/blarnix), *Lead Developer*
 - [Stephen](https://github.com/stephenm05), *Co-Lead Developer*
 - [Ryan](https://github.com/ryanshorey), *Developer*
 - [Nick](https://github.com/Nicholas-Munro), *Lead Designer*
## Mission Statement:
Empowering users to build effective AI habits aligned with long-term goals.
## Problem Statement:
AI makes errors, but it is hard to notice when you did not catch / correct it in its output. As generative AI continues to grow competent, it’s harder to spot errors. One may not even know the errors in order to find them. Though we don’t always know what is an error. This proves even more true if it’s assumed the specific agent is correct. However, if users know the agent made an error, the user would have addressed it. If an AI tool inserted errors on purpose into its output, and asked users to find them before using the output then they would have a basis in regards to their ability to catch and fix errors for reflecting on and improving that skill. This would not only lead users to take more caution, but also provide a deeper understanding and recognition of AI and its patterns. Users need expertise about what is good use of AI: To not only understand its imperfection of causing errors but understand the information they are being given. 

Reflecting on your agentic use can help improve your ability to use it, however, it's hard to remember how you're actually using them over time, the context of use, and if you are improving your ability to identify your usage of AI as a tool. This is because the human memory is limited and cannot recall specifics that well and is inconsistent. Computers have great recall and augment memory via search and the processing of past AI prompts and retain usage logs. 

Building expertise takes time, experimentation, and reflection, and to build that expertise you need to do the first two things, which are already hard. Somewhere in the world, there are people who have taken the time and effort to gain expertise, created documents, recommendations, and research on how to use generative AI more effectively or may abstain on its use at all, depending. If users had access to research-based or expert advice and practices around using it, they might learn from such resources and obtain more knowledge. How might we help people use generative AI better in a way that helps them notice the flaws and issues in their agentic interactions – by adding known errors, doesn't cause ignorant dependence, is more collaborative, helps people notice what could be changed for the better (via expert advice/resources), and actually become more reflective by improving their agentic use?

***
## App: KAIte
KAIte (*pronounced: kīte*) is an application extension built off of YESS Lab's WeFlect AI reflection application with an optional testing playground for improving users’ agentic error-detection skills and history tracking progress over time through a user account integrated with the University of Maine’s internal communication platform, CollaborAITE.

***
## Environment Setup:
### Prerequisites:
- A computer
- A shell
- NPM
- git

### Build Instructions:
1. Clone the repository:
```bash
git clone https://github.com/COS420-F25/F26-TeamB.git
```
2. Navigate to the project directory:
```bash
cd F26-TeamB
```
3. Navigate to the app directory:
```bash
cd kaite
```
4. If any modules have been added since the last build, run:
```bash
npm install
```
5. Launch the app:
```bash
npm run start
```
If the development environment has no private LAN address, the dev server
falls back to automatic host validation instead of disabling its host check.

### Running the Tests:
Run these from the `kaite` directory, after `npm install`:
```bash
npm test
```
This watches for changes and reruns the tests; press `q` to quit. To run the tests once and exit, the way CI does:
```bash
CI=true npm test -- --watch=false
```
Always run `npm install` and `npm test` inside `kaite`, not from the repository root.

#### Local Authentication:
Accounts created through the sign-up form are stored in the browser's local
storage. This is suitable for local development only; a backend authentication
service is required for production use.

### Reflection History:
Completed and in-progress reflection conversations are saved in browser local
storage under the signed-in account. The archive stores the reflection chat,
goal titles, answered takeaways, and a small set of summary metrics; imported AI
conversation logs are not copied into the archive. This local prototype is not
synced across devices and is not protected by production authentication. A
Firebase-backed identity and history store will be needed before deployment.
