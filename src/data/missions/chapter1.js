/**
 * Chapter 1: Terminal Fundamentals
 * Missions focused on basic Linux terminal skills
 */

export const CHAPTER_1_MISSIONS = {
  mission_1_1: {
    id: 'mission_1_1',
    chapter: 1,
    name: 'Initiation',
    description: 'Prove yourself to Vex by completing his terminal challenge',

    // NPC who gives this mission
    givenBy: 'vex',

    // Prerequisites (none for first mission)
    prerequisites: [],

    // Objectives
    objectives: [
      {
        id: 'talk_to_vex',
        type: 'dialogue',
        description: 'Talk to Vex and accept the mission',
        completed: false
      },
      {
        id: 'complete_challenge',
        type: 'terminal_challenge',
        description: 'Complete the terminal challenge on Vex\'s workstation',
        challengeId: 'vex_initiation_challenge',
        completed: false
      },
      {
        id: 'return_to_vex',
        type: 'dialogue',
        description: 'Return to Vex with the password',
        completed: false
      }
    },

    // Rewards for completion
    rewards: {
      xp: {
        navigation: 15,
        file_operations: 10
      },
      skillPoints: 1,
      items: ['vex_trust_token'],
      unlocks: ['mission_1_2'],
      relationship: {
        vex: +20
      },
      credentials: [] // No new credentials from this mission
    },

    // Flavor text
    briefing: `Vex wants to test your terminal skills before fully accepting you into The Collective. He's hidden a password somewhere in his personal terminal. Find it using basic commands.`,

    // Dialogue after completion
    completionDialogue: {
      vex: `Not bad, rookie. You found it faster than most. That was just the warm-up. The real challenges start now. Welcome to The Collective.`
    },

    // Current status
    status: 'available' // available | active | completed | failed
  },

  mission_1_2: {
    id: 'mission_1_2',
    chapter: 1,
    name: 'Digital Archaeology',
    description: 'Help Patch recover deleted files from an ExaCorp data dump',
    givenBy: 'patch',
    prerequisites: ['mission_1_1'],
    objectives: [
      {
        id: 'talk_to_patch',
        type: 'dialogue',
        description: 'Talk to Patch about the recovered data',
        completed: false
      },
      {
        id: 'find_employee_database',
        type: 'terminal_challenge',
        description: 'Locate the employee database in the data dump',
        challengeId: 'patch_archaeology_challenge',
        completed: false
      },
      {
        id: 'extract_credentials',
        type: 'terminal_challenge',
        description: 'Extract admin credentials from the database',
        challengeId: 'patch_extraction_challenge',
        completed: false
      }
    ],
    rewards: {
      xp: {
        file_operations: 20,
        text_processing: 15
      },
      skillPoints: 1,
      items: ['employee_database'],
      unlocks: ['mission_1_3', 'dougie_terminal_access'],
      relationship: {
        patch: +15,
        dougie: +10 // You discover Dougie in the employee list
      },
      credentials: [
        {
          terminalId: 'dougie_terminal',
          password: 'password123',
          source: 'Found in employee database'
        }
      ]
    },
    briefing: `Patch managed to pull data from ExaCorp's recycling servers. It's a mess of deleted files. Find the employee database - it might contain useful access credentials.`,
    status: 'locked'
  },

  mission_1_3: {
    id: 'mission_1_3',
    chapter: 1,
    name: 'Automation Protocol',
    description: 'Write a bash script to automate data collection from multiple servers',
    givenBy: 'vex',
    prerequisites: ['mission_1_2'],
    objectives: [
      {
        id: 'talk_to_vex_script',
        type: 'dialogue',
        description: 'Get briefing from Vex',
        completed: false
      },
      {
        id: 'write_collection_script',
        type: 'terminal_challenge',
        description: 'Create a bash script that collects data from server list',
        challengeId: 'vex_scripting_challenge',
        completed: false
      },
      {
        id: 'execute_script',
        type: 'terminal_challenge',
        description: 'Make the script executable and run it successfully',
        challengeId: 'vex_execution_challenge',
        completed: false
      }
    ],
    rewards: {
      xp: {
        scripting: 30,
        automation: 20
      },
      skillPoints: 2,
      items: ['armory_key'],
      unlocks: ['hideout_armory', 'ghost_available'],
      relationship: {
        vex: +25,
        ghost: +10 // Ghost is impressed and becomes available
      },
      credentials: [
        {
          terminalId: 'armory_terminal',
          password: 'STEEL_RAIN_47',
          source: 'Vex shared after mission'
        }
      ]
    },
    briefing: `We need to pull data from fifty ExaCorp servers simultaneously. Manual work would take days. You're going to write a script to automate it. This is where hackers separate from script kiddies.`,
    status: 'locked'
  }
};

// Export individual missions for easy access
export const MISSION_1_1 = CHAPTER_1_MISSIONS.mission_1_1;
export const MISSION_1_2 = CHAPTER_1_MISSIONS.mission_1_2;
export const MISSION_1_3 = CHAPTER_1_MISSIONS.mission_1_3;
