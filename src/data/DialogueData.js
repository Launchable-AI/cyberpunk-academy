import { MysteryData } from './MysteryQuest.js';

/**
 * DialogueData - Character information for Level 1 Mystery
 * Now integrated with quest system
 */

// Extract character data from MysteryData for easy access
const characters = MysteryData.characters;

export default {
    'zara-hacker': {
        ...characters['zara-hacker'],
        portrait: 'portrait-zara',
        greetings: [
            "*eyes narrow* Another stranger. What do you want?",
            "You're not corp, are you? *hand moves toward weapon*",
            "I don't know you. State your business."
        ],
        // Fallback responses if AI is off
        responses: {
            'corp': "Corps destroyed my life. Don't mention them to me.",
            'code': "You need to earn my trust first. I don't give away secrets.",
            'help': "Help? Fine. But prove you're not working for them first.",
            'neon': "There's still some light in this dark city. Some NEON left.",
            'default': "I don't trust easily. Show me you're worth trusting."
        }
    },

    'marcus-corporate': {
        ...characters['marcus-corporate'],
        portrait: 'portrait-marcus',
        greetings: [
            "*adjusts tie nervously* Keep this brief. Surveillance is everywhere.",
            "I shouldn't be talking to you. But... maybe that's the point.",
            "*glances around* You're not recording this, are you?"
        ],
        responses: {
            'family': "My daughter... she learns everything from the free net. They can't take that.",
            'megacorp': "The company... it's not what I thought it would be.",
            'code': "If I had something that could help... would you use it wisely?",
            'liberty': "Everyone deserves LIBERTY. Even if the corps don't agree.",
            'default': "I have to maintain appearances. But not everyone in a suit is the enemy."
        }
    },

    'kai-vendor': {
        ...characters['kai-vendor'],
        portrait: 'portrait-kai',
        greetings: [
            "Hey choom! Looking to trade? Information or merchandise?",
            "Kai's the name, deals are the game! What brings you by?",
            "Welcome, friend! Best prices, best intel in the district!"
        ],
        responses: {
            'buy': "I got what you need, choom. Credits or favors - both work.",
            'info': "Ah, an information seeker! I like you. What have you heard so far?",
            'code': "The PROTOCOL? Maybe. What are you offering in trade?",
            'network': "The free net? Worth saving, no doubt. I know the PROTOCOL.",
            'default': "Everything has a price, choom. But for you? Let's talk."
        }
    },

    'echo-netrunner': {
        ...characters['echo-netrunner'],
        portrait: 'portrait-echo',
        greetings: [
            "*eyes glow purple* You're here about the code. Good. Time is short.",
            "The free net dies in 48 hours unless we act. Do you have it?",
            "I can see the data streams collapsing. Tell me you found the code."
        ],
        responses: {
            'code': "Three fragments. NEON. LIBERTY. PROTOCOL. Find them all.",
            'help': "I need the complete access code. Talk to Zara, Marcus, and Kai.",
            'NEON LIBERTY PROTOCOL': "YES! That's it! *eyes flash* Initiating... The protocol is running. The net is saved!",
            'default': "Focus. Every second counts. Find the code fragments."
        }
    },

    'player': {
        name: 'You',
        portrait: 'portrait-zara'
    }
};
