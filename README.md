# Kernel Nexus

I want to build the core of a new operating system from the ground up. This shouldn't be the UI or the apps, but the fundamental kernel that manages everything under the hood. It needs to be the central brain that talks to all the hardware components—the CPU, memory, storage, and other devices.



This kernel should be able to run multiple programs at once, manage how they access system resources, and handle the file system for reading and writing data. It'll need a system for loading drivers so it can support different kinds of hardware. Let's build this in C to get the best possible performance and low-level control over the hardware. Start by setting up the main architecture for resource management, process scheduling, and the basic driver model.similar to kali linux

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/705f63e5-f373-46eb-bb9e-c24f4012e466).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
