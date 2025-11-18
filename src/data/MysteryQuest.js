/**
 * Level 1 Mystery: "The Neon Liberty Protocol"
 *
 * PLOT:
 * MegaCorp is planning to shut down the free internet in the district.
 * A rogue corp insider left an access code that can stop it, but the code
 * is split across multiple people who don't fully trust each other.
 *
 * OBJECTIVE:
 * Discover the three-word code by talking to NPCs and piece together:
 * "NEON LIBERTY PROTOCOL"
 * Then speak it to Dr. Echo to complete Level 1.
 */

export const MysteryData = {
    title: "The Neon Liberty Protocol",
    description: "The free internet is dying. Find the access code before it's too late.",
    secretPhrase: "NEON LIBERTY PROTOCOL",

    characters: {
        'zara-hacker': {
            id: 'zara-hacker',
            name: 'Zara Chen',
            title: 'Rogue Hacker',
            codeword: 'NEON',

            backstory: `Former MegaCorp security analyst who discovered the shutdown plan.
            Escaped three months ago with fragments of data. Now lives in the shadows,
            paranoid but determined. Has neon blue hair she dyes to spite her old employers.
            Trusts no one easily but respects skill and determination.`,

            personality: `Paranoid, sharp, defensive. Quick to test people's motives.
            Uses hacker slang. Once you earn her trust, she's fiercely loyal.
            Hates corporate types. Respects those who know tech.`,

            clueHints: [
                "She mentions seeing something 'bright as neon' in the corp databases",
                "When asked about hope, she says 'There's still some NEON left in this dark city'",
                "She'll only reveal 'NEON' if asked directly about the code and you've proven you're not corp"
            ],

            questFlags: {
                trustLevel: 0, // 0-3, needs 2 to reveal code
                askedAboutCorp: false,
                askedAboutEscape: false,
                askedAboutHope: false,
                locked: false, // If true, won't talk anymore
                lockReason: '' // Why they locked player out
            },

            failureConditions: [
                "If player mentions working for MegaCorp or being corporate",
                "If player is rude or dismissive",
                "If player demands the code without building trust",
                "If player threatens or tries to hack her"
            ]
        },

        'marcus-corporate': {
            id: 'marcus-corporate',
            name: 'Marcus Gray',
            title: 'Conflicted Corporate',
            codeword: 'LIBERTY',

            backstory: `Mid-level MegaCorp manager who's grown disillusioned.
            Sees the shutdown plan as going too far. His daughter uses the free net
            to learn - he can't let them take that away. Secretly feeds info to resistance
            but maintains his corporate facade. Drinks too much synth-coffee to cope with guilt.`,

            personality: `Outwardly cold and corporate, but cracks show through.
            Speaks in business jargon but occasionally lets slip his real feelings.
            Protective of family. Terrified of being caught. Will help if approached carefully.`,

            clueHints: [
                "He mutters about 'the last LIBERTY they'll take from us'",
                "When discussing family, he says 'Everyone deserves LIBERTY to learn'",
                "He'll share 'LIBERTY' if you mention protecting innocent people"
            ],

            questFlags: {
                trustLevel: 0,
                talkedAboutFamily: false,
                expressedConcern: false,
                offeredHelp: false,
                locked: false,
                lockReason: ''
            },

            failureConditions: [
                "If player celebrates corporate power or defends MegaCorp",
                "If player threatens to report him",
                "If player is aggressive or demanding",
                "If player shows no concern for innocent people"
            ]
        },

        'kai-vendor': {
            id: 'kai-vendor',
            name: 'Kai "Cyber" Rodriguez',
            title: 'Information Broker',
            codeword: 'PROTOCOL',

            backstory: `Street vendor by day, information broker by night.
            His cybernetic arm was a black-market mod gone wrong - now it's his trademark.
            Knows everyone, hears everything. Operates on favors and credits.
            Has connections to both corp insiders and street hackers.
            Plays both sides but ultimately believes in keeping the net free.`,

            personality: `Friendly but transactional. Everything has a price.
            Uses street slang ('choom', 'preem', 'nova'). Warm to regulars,
            calculating with strangers. Loves gossip and secrets. Will trade info for info.`,

            clueHints: [
                "He knows 'the PROTOCOL that could change everything'",
                "When asked what he sells, he says 'Access. The PROTOCOL to freedom.'",
                "He'll trade 'PROTOCOL' if you share info from the other NPCs"
            ],

            questFlags: {
                sharedInfo: 0,
                boughtSomething: false,
                askedAboutNetwork: false,
                locked: false,
                lockReason: ''
            },

            failureConditions: [
                "If player refuses to trade or is selfish with information",
                "If player insults street vendors or acts superior",
                "If player tries to steal or threatens violence",
                "If player wastes his time without offering anything"
            ]
        },

        'echo-netrunner': {
            id: 'echo-netrunner',
            name: 'Dr. Evelyn "Echo" Park',
            title: 'Legendary Netrunner',
            codeword: null, // She needs the FULL code

            backstory: `The best netrunner in the city. Built the free net's infrastructure
            in the first place. Now in hiding since MegaCorp marked her. Her neural implants
            are so advanced she can see data streams in the air. Needs the access code to
            deploy a defense against the shutdown. Time is running out.`,

            personality: `Intense, focused, brilliant. Speaks in tech metaphors.
            Doesn't have time for small talk but respects dedication. Her eyes glow slightly
            from her implants. Gets impatient but knows she needs help. Will unlock Level 2
            if you bring her the complete code.`,

            questFlags: {
                metPlayer: false,
                explainedMission: false,
                receivedCode: false
            }
        }
    },

    // Quest progression
    questSteps: [
        {
            id: 'meet-echo',
            title: 'Find Dr. Echo',
            description: 'Locate the legendary netrunner',
            complete: false
        },
        {
            id: 'gather-codewords',
            title: 'Collect the Code Fragments',
            description: 'Talk to contacts around the city (0/3)',
            complete: false,
            progress: 0,
            required: 3
        },
        {
            id: 'deliver-code',
            title: 'Return to Dr. Echo',
            description: 'Speak the complete code',
            complete: false
        }
    ]
};

export default MysteryData;
