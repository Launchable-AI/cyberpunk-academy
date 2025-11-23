/**
 * Vex's Initiation Challenge - Mission 1.1
 * Teaches: ls, cd, cat, grep
 * Goal: Find password hidden in filesystem
 */

export const VEX_INITIATION_CHALLENGE = {
  id: 'vex_initiation_challenge',
  name: 'Find the Hidden Password',
  description: 'Navigate Vex\'s terminal and find the password he hid',
  difficulty: 'beginner',
  estimatedTime: '5-10 minutes',

  // Terminal setup - files to pre-populate in Docker container
  terminalSetup: {
    workingDirectory: '/home/hacker',
    files: {
      'welcome.txt': `Good. You can read.

Now dig deeper. The password is hidden somewhere in this system.
I've left a trail. Follow it.

Start by exploring the classified directory.

- Vex`,

      'readme.txt': `HACKER ACADEMY - README

This is a decoy file. Nothing useful here.
Keep looking.`,

      'classified/notes.txt': `OPERATIONAL NOTES - DAY 47

- Server maintenance scheduled for 0300 hours
- New recruit showing promise
- Remember to update security protocols
- Coffee machine still broken (priorities, people!)`,

      'classified/meetings.txt': `UPCOMING MEETINGS

Mon 0800 - Strategy session
Tue 1400 - Training review
Wed 0900 - Intel briefing
Thu 1600 - Resource allocation`,

      'classified/secrets.txt': `CLASSIFIED INFORMATION

Access Code: ALPHA_PRIME

This terminal is for authorized personnel only.
Unauthorized access will be logged and investigated.`,

      'classified/decoy.txt': `Nice try, but this isn't it.
Keep searching.`
    }
  },

  // Challenge steps - guide player through learning
  steps: [
    {
      step: 1,
      instruction: 'List the files in the current directory to see what Vex left for you',
      hints: [
        'There\'s a command to list directory contents',
        'The command is two letters: l and s',
        'Type: ls'
      ],
      validation: {
        type: 'command',
        commandPattern: /^ls\s*(-[lah]*\s*)?$/,
        minimumRequired: false,
        successMessage: 'Good! You see welcome.txt and readme.txt. Let\'s check welcome.txt first.',
        failureHints: [
          'Try typing: ls',
          'The ls command shows files in the current directory'
        ]
      },
      xpReward: 2
    },

    {
      step: 2,
      instruction: 'Read the welcome.txt file to get your next clue',
      hints: [
        'Use the cat command to display file contents',
        'Format: cat filename',
        'Type: cat welcome.txt'
      ],
      validation: {
        type: 'command',
        commandPattern: /cat\s+welcome\.txt/,
        outputMustContain: 'classified',
        successMessage: 'The file mentions a "classified" directory. Let\'s investigate.',
        failureHints: [
          'Use cat to read files',
          'Try: cat welcome.txt'
        ]
      },
      xpReward: 3
    },

    {
      step: 3,
      instruction: 'Navigate into the classified directory',
      hints: [
        'Use cd to change directories',
        'Format: cd directory_name',
        'Type: cd classified'
      ],
      validation: {
        type: 'command',
        commandPattern: /cd\s+classified/,
        verifyPwd: /classified/,
        successMessage: 'You\'re now in the classified directory. What secrets does Vex keep here?',
        failureHints: [
          'Use cd to move between directories',
          'Try: cd classified'
        ]
      },
      xpReward: 3
    },

    {
      step: 4,
      instruction: 'List files in the classified directory to see what\'s available',
      hints: [
        'Use ls again to see files in this directory',
        'Type: ls'
      ],
      validation: {
        type: 'command',
        commandPattern: /^ls/,
        outputMustContain: 'secrets.txt',
        successMessage: 'Several files here. One is named secrets.txt - promising!',
        failureHints: [
          'Type ls to see the files'
        ]
      },
      xpReward: 2
    },

    {
      step: 5,
      instruction: 'Search all .txt files in this directory for the word "password" or "code"',
      hints: [
        'grep searches file contents for patterns',
        'Use: grep "password" *.txt to search all text files',
        'Or check secrets.txt directly with: cat secrets.txt'
      ],
      validation: {
        type: 'command_or',
        validations: [
          {
            type: 'command',
            commandPattern: /grep.*password.*\.txt/,
            outputMustContain: 'ALPHA_PRIME'
          },
          {
            type: 'command',
            commandPattern: /grep.*code.*\.txt/,
            outputMustContain: 'ALPHA_PRIME'
          },
          {
            type: 'command',
            commandPattern: /cat\s+secrets\.txt/,
            outputMustContain: 'ALPHA_PRIME'
          }
        ],
        successMessage: 'Excellent! You found it: ALPHA_PRIME\n\nHead back to Vex and tell him the password.',
        failureHints: [
          'Try: grep "password" *.txt',
          'Or: cat secrets.txt',
          'grep searches file contents for text patterns'
        ]
      },
      xpReward: 5,
      completesChallenge: true
    }
  ],

  // Total XP for completing challenge
  totalXP: 15,

  // Skills this challenge teaches
  skillsTaught: [
    'navigation_basic',
    'file_reading_basic',
    'text_search_basic'
  ],

  // Skills required (none for first challenge)
  skillsRequired: [],

  // Success criteria
  successCriteria: {
    type: 'password_found',
    password: 'ALPHA_PRIME',
    mustReturnToNPC: true
  },

  // Failure conditions (optional)
  failureConditions: [
    {
      type: 'attempts_exceeded',
      maxAttempts: null, // No limit for first mission
      penalty: 'none'
    }
  ],

  // What happens after completion
  onComplete: {
    message: 'Challenge Complete! You\'ve proven you can navigate a terminal and find hidden information. Return to Vex to complete the mission.',
    unlocks: ['mission_1_1_objective_complete_challenge'],
    notification: {
      title: 'Terminal Challenge Complete!',
      body: 'Password found: ALPHA_PRIME',
      type: 'success'
    }
  }
};
