/**
 * SkillTree - Tracks learned terminal commands and skills
 * Unlocks as player uses commands in terminals
 */

export class SkillTree {
    constructor() {
        this.skills = this.load();
        this.commandDefinitions = this.getCommandDefinitions();
    }

    /**
     * Load skill data from localStorage
     */
    load() {
        const saved = localStorage.getItem('hacker_academy_skills');
        if (saved) {
            return JSON.parse(saved);
        }
        return {
            unlockedCommands: [], // Array of command names
            commandUsageCount: {}, // command -> count
            categories: {
                navigation: 0,      // XP in this category
                file_operations: 0,
                text_processing: 0,
                permissions: 0,
                scripting: 0,
                system: 0
            }
        };
    }

    /**
     * Save skill data to localStorage
     */
    save() {
        localStorage.setItem('hacker_academy_skills', JSON.stringify(this.skills));
    }

    /**
     * Define all trackable commands with metadata
     */
    getCommandDefinitions() {
        return {
            // Navigation
            'ls': {
                name: 'ls',
                displayName: 'List Files',
                category: 'navigation',
                description: 'Lists files and directories in the current location',
                usage: 'ls [options] [path]',
                examples: ['ls', 'ls -la', 'ls /home'],
                xpValue: 5,
                icon: '📁'
            },
            'cd': {
                name: 'cd',
                displayName: 'Change Directory',
                category: 'navigation',
                description: 'Navigate to a different directory',
                usage: 'cd <directory>',
                examples: ['cd documents', 'cd ..', 'cd /home'],
                xpValue: 5,
                icon: '📂'
            },
            'pwd': {
                name: 'pwd',
                displayName: 'Print Working Directory',
                category: 'navigation',
                description: 'Shows your current location in the filesystem',
                usage: 'pwd',
                examples: ['pwd'],
                xpValue: 3,
                icon: '📍'
            },

            // File Operations
            'cat': {
                name: 'cat',
                displayName: 'Concatenate/View File',
                category: 'file_operations',
                description: 'Display the contents of a file',
                usage: 'cat <filename>',
                examples: ['cat readme.txt', 'cat file1.txt file2.txt'],
                xpValue: 5,
                icon: '📄'
            },
            'mkdir': {
                name: 'mkdir',
                displayName: 'Make Directory',
                category: 'file_operations',
                description: 'Create a new directory',
                usage: 'mkdir <directory_name>',
                examples: ['mkdir projects', 'mkdir -p foo/bar/baz'],
                xpValue: 5,
                icon: '📁'
            },
            'touch': {
                name: 'touch',
                displayName: 'Create File',
                category: 'file_operations',
                description: 'Create an empty file or update timestamp',
                usage: 'touch <filename>',
                examples: ['touch newfile.txt', 'touch file1 file2 file3'],
                xpValue: 5,
                icon: '📝'
            },
            'rm': {
                name: 'rm',
                displayName: 'Remove File',
                category: 'file_operations',
                description: 'Delete files or directories',
                usage: 'rm <filename>',
                examples: ['rm oldfile.txt', 'rm -r directory', 'rm -f file'],
                xpValue: 7,
                icon: '🗑️'
            },
            'cp': {
                name: 'cp',
                displayName: 'Copy',
                category: 'file_operations',
                description: 'Copy files or directories',
                usage: 'cp <source> <destination>',
                examples: ['cp file.txt backup.txt', 'cp -r folder newfolder'],
                xpValue: 7,
                icon: '📋'
            },
            'mv': {
                name: 'mv',
                displayName: 'Move/Rename',
                category: 'file_operations',
                description: 'Move or rename files and directories',
                usage: 'mv <source> <destination>',
                examples: ['mv oldname.txt newname.txt', 'mv file.txt /home/documents/'],
                xpValue: 7,
                icon: '↔️'
            },

            // Text Processing
            'grep': {
                name: 'grep',
                displayName: 'Search Text',
                category: 'text_processing',
                description: 'Search for patterns in files',
                usage: 'grep <pattern> <files>',
                examples: ['grep "password" *.txt', 'grep -r "TODO" .', 'grep -i "error" log.txt'],
                xpValue: 10,
                icon: '🔍'
            },
            'head': {
                name: 'head',
                displayName: 'Show First Lines',
                category: 'text_processing',
                description: 'Display the first lines of a file',
                usage: 'head <filename>',
                examples: ['head file.txt', 'head -n 20 log.txt'],
                xpValue: 5,
                icon: '⬆️'
            },
            'tail': {
                name: 'tail',
                displayName: 'Show Last Lines',
                category: 'text_processing',
                description: 'Display the last lines of a file',
                usage: 'tail <filename>',
                examples: ['tail file.txt', 'tail -f log.txt', 'tail -n 50 error.log'],
                xpValue: 5,
                icon: '⬇️'
            },
            'wc': {
                name: 'wc',
                displayName: 'Word Count',
                category: 'text_processing',
                description: 'Count lines, words, and characters in files',
                usage: 'wc <filename>',
                examples: ['wc file.txt', 'wc -l file.txt', 'wc -w document.txt'],
                xpValue: 5,
                icon: '🔢'
            },
            'sort': {
                name: 'sort',
                displayName: 'Sort Lines',
                category: 'text_processing',
                description: 'Sort lines of text alphabetically or numerically',
                usage: 'sort <filename>',
                examples: ['sort names.txt', 'sort -n numbers.txt', 'sort -r file.txt'],
                xpValue: 7,
                icon: '📊'
            },

            // Permissions
            'chmod': {
                name: 'chmod',
                displayName: 'Change Permissions',
                category: 'permissions',
                description: 'Modify file permissions (read, write, execute)',
                usage: 'chmod <mode> <file>',
                examples: ['chmod +x script.sh', 'chmod 755 file', 'chmod -R 644 folder'],
                xpValue: 10,
                icon: '🔐'
            },

            // System
            'echo': {
                name: 'echo',
                displayName: 'Echo Text',
                category: 'system',
                description: 'Print text to the terminal',
                usage: 'echo <text>',
                examples: ['echo "Hello World"', 'echo $PATH', 'echo "text" > file.txt'],
                xpValue: 3,
                icon: '💬'
            },
            'clear': {
                name: 'clear',
                displayName: 'Clear Screen',
                category: 'system',
                description: 'Clear the terminal screen',
                usage: 'clear',
                examples: ['clear'],
                xpValue: 1,
                icon: '🧹'
            },
            'exit': {
                name: 'exit',
                displayName: 'Exit',
                category: 'system',
                description: 'Exit the current terminal session',
                usage: 'exit',
                examples: ['exit'],
                xpValue: 1,
                icon: '🚪'
            },
            'whoami': {
                name: 'whoami',
                displayName: 'Who Am I',
                category: 'system',
                description: 'Display current username',
                usage: 'whoami',
                examples: ['whoami'],
                xpValue: 2,
                icon: '👤'
            },
            'ps': {
                name: 'ps',
                displayName: 'Process Status',
                category: 'system',
                description: 'Show running processes',
                usage: 'ps [options]',
                examples: ['ps', 'ps aux', 'ps -ef'],
                xpValue: 7,
                icon: '⚙️'
            },
            'kill': {
                name: 'kill',
                displayName: 'Kill Process',
                category: 'system',
                description: 'Terminate a running process',
                usage: 'kill <pid>',
                examples: ['kill 1234', 'kill -9 5678'],
                xpValue: 8,
                icon: '💀'
            },

            // Scripting
            'bash': {
                name: 'bash',
                displayName: 'Bash Shell',
                category: 'scripting',
                description: 'Execute bash scripts',
                usage: 'bash <script.sh>',
                examples: ['bash script.sh', 'bash -x debug.sh'],
                xpValue: 10,
                icon: '📜'
            }
        };
    }

    /**
     * Record command usage
     * Call this when player executes a command in terminal
     */
    recordCommand(commandLine) {
        // Parse command (first word before space or pipe)
        const command = commandLine.trim().split(/[\s|]/)[0].toLowerCase();

        if (!command) return null;

        // Check if this is a tracked command
        const commandDef = this.commandDefinitions[command];
        if (!commandDef) return null;

        // Increment usage count
        if (!this.skills.commandUsageCount[command]) {
            this.skills.commandUsageCount[command] = 0;
        }
        this.skills.commandUsageCount[command]++;

        // Check if this is first time using this command
        const isNewCommand = !this.skills.unlockedCommands.includes(command);

        if (isNewCommand) {
            // Unlock the command
            this.skills.unlockedCommands.push(command);

            // Add XP to category
            this.skills.categories[commandDef.category] += commandDef.xpValue;

            // Save
            this.save();

            console.log(`🎓 New skill unlocked: ${commandDef.displayName} (+${commandDef.xpValue} XP)`);

            return {
                unlocked: true,
                command: commandDef,
                totalXP: this.getTotalXP()
            };
        } else {
            // Already unlocked, just increment count
            this.save();
            return {
                unlocked: false,
                command: commandDef,
                usageCount: this.skills.commandUsageCount[command]
            };
        }
    }

    /**
     * Check if command is unlocked
     */
    isUnlocked(command) {
        return this.skills.unlockedCommands.includes(command);
    }

    /**
     * Get all unlocked commands
     */
    getUnlockedCommands() {
        return this.skills.unlockedCommands.map(cmd => this.commandDefinitions[cmd]).filter(Boolean);
    }

    /**
     * Get commands by category
     */
    getCommandsByCategory(category) {
        return Object.values(this.commandDefinitions)
            .filter(cmd => cmd.category === category);
    }

    /**
     * Get unlocked commands by category
     */
    getUnlockedByCategory(category) {
        return this.skills.unlockedCommands
            .map(cmd => this.commandDefinitions[cmd])
            .filter(cmd => cmd && cmd.category === category);
    }

    /**
     * Get total XP
     */
    getTotalXP() {
        return Object.values(this.skills.categories).reduce((sum, xp) => sum + xp, 0);
    }

    /**
     * Get XP for category
     */
    getCategoryXP(category) {
        return this.skills.categories[category] || 0;
    }

    /**
     * Get skill tree stats
     */
    getStats() {
        const totalCommands = Object.keys(this.commandDefinitions).length;
        const unlockedCount = this.skills.unlockedCommands.length;
        const totalXP = this.getTotalXP();

        return {
            totalCommands,
            unlockedCount,
            progressPercent: Math.round((unlockedCount / totalCommands) * 100),
            totalXP,
            categories: this.skills.categories
        };
    }

    /**
     * Reset skill tree (new game)
     */
    reset() {
        this.skills = {
            unlockedCommands: [],
            commandUsageCount: {},
            categories: {
                navigation: 0,
                file_operations: 0,
                text_processing: 0,
                permissions: 0,
                scripting: 0,
                system: 0
            }
        };
        this.save();
    }
}

// Singleton instance
export const skillTree = new SkillTree();
