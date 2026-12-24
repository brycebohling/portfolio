---
title: Pong
summary: The classic, rebuilt as a desktop game. Multiplayer proof of concept.
shelf: fun
order: 50
made: "2025"
kind: Multiplayer desktop game
cover: ../../assets/covers/pong.png
links:
    - label: Mac
      url: https://downloads.brycebohling.com/PongV1.0.0.zip
      download: true
    - label: Windows
      url: https://downloads.brycebohling.com/PongWinV1.0.0.zip
      download: true
takeaways:
    - title: Multiplayer exponentially complicates development.
      text: Even a game as simple as Pong gets much harder once every action has to stay in sync between players.
    - title: Prototype the tech before committing.
      text: Building something small and familiar let me judge ECS networking itself before betting a full-scale project on it.
learned:
    - Entity Component System (ECS)
    - Networking fundamentals
used:
    - Unity
    - C#
---

A proof of concept to test Unity's ECS networking. It is powerful and can handle a huge number of objects, and I wanted to find out whether I'd want to build a full-scale multiplayer project with it.
