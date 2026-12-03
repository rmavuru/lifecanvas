export const pages = [
  {
    slug: "online-focus-timer",
    title: "Online focus timer",
    description:
      "Set a clear intention, choose a focus window and keep track of the time you invest.",
    path: "/focus/",
    action: "Open Focus Studio",
    sections: [
      [
        "Start with one outcome",
        "Write down what you want to finish before starting the timer. “Outline the first section” gives you an easier starting point than “work on the report.”",
      ],
      [
        "Find a pace that fits",
        "Use the countdown when your work fits within a deadline. Use the stopwatch when you want to see how long an open-ended task takes. Switch to Pomodoro to alternate focus and breaks.",
      ],
      [
        "Connect a session to a goal",
        "Create a time-based goal in Life Investments and select it before a focus session. Logged time shows what you invested in the activity.",
      ],
    ],
  },
  {
    slug: "pomodoro-timer",
    title: "Pomodoro timer",
    description:
      "Alternate focused work and breaks with a customizable Pomodoro timer.",
    path: "/focus/?mode=pomodoro",
    action: "Open a Pomodoro timer",
    sections: [
      [
        "Try a 25-minute focus block",
        "Choose one task, then give it 25 minutes. Follow the focus block with a five-minute break. Repeat only as long as you have time and energy for it.",
      ],
      [
        "Plan for interruptions",
        "Jot down unrelated ideas as they come up. Pause if something needs your immediate attention, then resume when you’re ready.",
      ],
      [
        "Adjust work and breaks",
        "Shorten the block when you’re easing into a task. Give yourself longer breaks after a demanding session or when you need time away from the screen.",
      ],
    ],
  },
  {
    slug: "aesthetic-study-timer",
    title: "Aesthetic study timer",
    description:
      "Build a calm study space with a timer, fullscreen scenery and optional ambient sound.",
    path: "/focus/?preset=study&environment=grand-library",
    action: "Open the study timer",
    sections: [
      [
        "Set up your space",
        "Choose a background that makes the time easy to read. Use fullscreen on a second display, or minimal mode if you want fewer controls on screen.",
      ],
      [
        "Study for recall",
        "Use part of the session to close your notes and answer questions from memory. Mark the topics you struggled to answer so you know where to begin next time.",
      ],
      [
        "Choose your sound level",
        "Study in silence or add an ambient layer at a low volume. You can always lower the master volume without changing the mix.",
      ],
    ],
  },
  {
    slug: "25-minute-timer",
    title: "25-minute timer",
    description:
      "Use a 25-minute countdown for a short task, a study block or the first draft of an idea.",
    path: "/focus/?mode=timer&minutes=25",
    action: "Open a 25-minute timer",
    sections: [
      [
        "Break the task down",
        "Pick a part you can finish in one sitting, such as drafting an introduction or reviewing a short chapter.",
      ],
      [
        "Leave yourself a next step",
        "When the time ends, write down exactly where to start next time. If you want a built-in break between blocks, use Pomodoro mode.",
      ],
    ],
  },
  {
    slug: "50-minute-timer",
    title: "50-minute timer",
    description:
      "Make room for longer work with a 50-minute countdown and a natural stopping point.",
    path: "/focus/?mode=timer&minutes=50",
    action: "Open a 50-minute timer",
    sections: [
      [
        "Choose a larger piece of work",
        "A 50-minute block gives you time to read a longer paper, solve several practice problems or revise a draft without restarting the timer.",
      ],
      [
        "Reserve time to reset",
        "If you have an hour available, use the last ten minutes to take a break or prepare your next task.",
      ],
    ],
  },
  {
    slug: "60-minute-timer",
    title: "60-minute timer",
    description:
      "Use a one-hour countdown for creative work, practice or a project session.",
    path: "/focus/?mode=timer&minutes=60",
    action: "Open a 60-minute timer",
    sections: [
      [
        "Block a full hour",
        "Gather your materials before you start. If you’re sharing the hour with someone, agree on what you want to finish and when you’ll check in.",
      ],
      [
        "Wrap up before the block ends",
        "Set aside the last few minutes to save your work, note unfinished items and decide whether you need another session.",
      ],
    ],
  },
  {
    slug: "online-reading-timer",
    title: "Online reading timer",
    description:
      "Set aside time for a book and track your reading habit in Life Investments.",
    path: "/focus/?preset=reading",
    action: "Open a reading session",
    sections: [
      [
        "Pick a reading rhythm",
        "Use a countdown if you have a fixed window. Try the stopwatch if you’d like to finish a chapter at your own pace.",
      ],
      [
        "Build toward a reading goal",
        "Set a personal target in hours and attach reading sessions to it. A time goal can include different formats, reading speeds and kinds of books.",
      ],
    ],
  },
  {
    slug: "deep-work-timer",
    title: "Deep work timer",
    description:
      "Create protected time for demanding projects, then see how your sessions add up.",
    path: "/focus/?preset=deep-work",
    action: "Open a deep work session",
    sections: [
      [
        "Name the problem",
        "Use your session intention to specify the problem you plan to tackle. Gather references, close unrelated tabs and give yourself a clear stopping point.",
      ],
      [
        "Reduce decisions during the block",
        "Pick the room, sound and timer mode before starting. If a separate task comes to mind, write it down and return to the work in front of you.",
      ],
      [
        "Review what moved forward",
        "Use your session history to see when you made time for the project. A brief note at the end of the block can help you choose the next task.",
      ],
    ],
  },
  {
    slug: "fullscreen-clock",
    title: "Fullscreen clock",
    description:
      "Display your local time on a calm fullscreen clock for a desk, classroom or second monitor.",
    path: "/focus/?mode=clock",
    action: "Open the clock",
    sections: [
      [
        "Set up a shared display",
        "Open the clock and choose fullscreen if your browser supports it. A quiet scene can make the clock easy to see without adding more text to the display.",
      ],
      [
        "Check the time source",
        "The clock follows the device’s current time and time zone. Your device or browser may sleep or exit fullscreen when you switch apps.",
      ],
    ],
  },
  {
    slug: "rainy-study-room",
    title: "Rainy study room",
    description:
      "Open a virtual rainy café, turn on the sound of rain and study in your browser.",
    path: "/focus/?preset=study&environment=rainy-cafe&sound=rain",
    action: "Open the rainy study room",
    sections: [
      [
        "Settle into the room",
        "Choose a study task, then start the timer when you’re ready. To hear the rain, activate sound from the mixer.",
      ],
      [
        "Make the rain your own",
        "Mix in the café layer for a busier atmosphere or keep rain as the only sound. Use the master control to lower the whole mix when it starts to compete with your work.",
      ],
    ],
  },
  {
    slug: "brown-noise-for-focus",
    title: "Brown noise for focus",
    description:
      "Try a low, steady ambient sound and adjust its volume in your browser.",
    path: "/focus/?sound=brown&panel=sounds",
    action: "Open brown noise",
    sections: [
      [
        "What does brown noise sound like?",
        "Brown noise puts more energy in low frequencies than white noise, which can make it sound like a softer rumble.",
      ],
      [
        "Try a low volume",
        "Use the mixer to start quietly. Compare it with silence or with a nature layer and keep whichever setup feels least distracting. Focus preferences vary from person to person.",
      ],
    ],
  },
  {
    slug: "ambient-sound-mixer",
    title: "Ambient sound mixer",
    description:
      "Mix rain, ocean, fireplace, forest, brown noise and café sounds at independent levels.",
    path: "/focus/?panel=sounds",
    action: "Open the sound mixer",
    sections: [
      [
        "Build from one layer",
        "Pick a base sound like rain or ocean. Add a quieter accent layer, such as forest or fireplace, and notice whether the mix stays in the background.",
      ],
      [
        "Control the whole room",
        "Use the master volume to change the overall level while keeping your mix. Browser audio starts after an interaction, so open the mixer when you’re ready to listen.",
      ],
    ],
  },
  {
    slug: "birthday-countdown",
    title: "Birthday countdown",
    description:
      "Create a themed countdown for an upcoming birthday and share the event when you choose.",
    path: "/countdown/?type=birthday",
    action: "Create a birthday countdown",
    sections: [
      [
        "Choose the moment to count down to",
        "Set the birthday at midnight in your local time or use the actual party start time. Pick a title and color theme to make it your own.",
      ],
      [
        "Share the countdown",
        "You can download a card or include the title and date in a live link. Use a title you’re comfortable sharing with anyone who receives the link.",
      ],
    ],
  },
  {
    slug: "vacation-countdown",
    title: "Vacation countdown",
    description:
      "Count down to a break, departure or arrival with a themed online countdown.",
    path: "/countdown/?type=vacation",
    action: "Create a vacation countdown",
    sections: [
      [
        "Pick the start of your vacation",
        "Count down to the end of your last workday, or set a departure time. Date and time are entered in your current time zone and displayed in the viewer’s local time.",
      ],
      [
        "Share with your travel group",
        "Use a general event title when you share the countdown. Precise itineraries and contact information can stay in your private trip plans.",
      ],
    ],
  },
  {
    slug: "year-progress",
    title: "Year progress",
    description:
      "See how much of the current year has elapsed and visualize the year one day at a time.",
    path: "/visualizer/",
    action: "View year progress",
    sections: [
      [
        "Use today as a reference point",
        "Look at elapsed days alongside the days ahead. The grid can help you choose the right timeframe for a seasonal goal or a project you want to finish this year.",
      ],
      [
        "Read the result in context",
        "Leap years have 366 days and common years have 365. The current day and year follow your local calendar.",
      ],
    ],
  },
  {
    slug: "life-in-weeks-calendar",
    title: "Life in weeks calendar",
    description:
      "See your age and a planning horizon on a grid of weeks, with dates stored in your browser.",
    path: "/visualizer/?view=weeks",
    action: "Open the life-in-weeks calendar",
    sections: [
      [
        "Pick a planning horizon",
        "Enter your birth date and choose the size of the grid. Treat the horizon as a planning assumption. You can change it whenever it helps you see things differently.",
      ],
      [
        "Make space for milestones",
        "Use the timeline to mark events you are looking forward to. Think about the projects, people and activities you want to make time for.",
      ],
    ],
  },
];
