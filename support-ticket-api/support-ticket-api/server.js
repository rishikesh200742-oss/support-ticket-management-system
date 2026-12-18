const http = require('http');

// Sample support tickets
let tickets = [
    { id: 1, title: "Unable to login", description: "Login page shows an error", category: "Account", priority: "high", status: "open", assignedTo: "Support Team" },
    { id: 2, title: "Payment confirmation missing", description: "Payment completed but receipt not received", category: "Payment", priority: "medium", status: "in-progress", assignedTo: "Billing Team" },
    { id: 3, title: "Change profile details", description: "Need to update phone number", category: "Account", priority: "low", status: "closed", assignedTo: "Support Team" }
];

let nextId = 4;

function getBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';

        req.on('data', chunk => {
            body += chunk;
            if (body.length > 1_000_000) {
                reject(new Error('Request body too large'));
                req.destroy();
            }
        });

        req.on('end', () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(error);
            }
        });

        req.on('error', reject);
    });
}

function send(res, status, data) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(data));
}

function validTicket(data) {
    return (
        typeof data.title === 'string' && data.title.trim() &&
        typeof data.description === 'string' && data.description.trim() &&
        typeof data.category === 'string' && data.category.trim() &&
        ['low', 'medium', 'high'].includes(data.priority) &&
        ['open', 'in-progress', 'closed'].includes(data.status) &&
        typeof data.assignedTo === 'string' && data.assignedTo.trim()
    );
}

const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        return res.end();
    }

    const url = new URL(req.url, 'http://localhost:3000');
    const path = url.pathname;

    try {
        // GET - List tickets with filters
        if (req.method === 'GET' && path === '/tickets') {
            let result = [...tickets];

            const status = url.searchParams.get('status');
            const priority = url.searchParams.get('priority');
            const category = url.searchParams.get('category');

            if (status) {
                result = result.filter(ticket => ticket.status === status);
            }

            if (priority) {
                result = result.filter(ticket => ticket.priority === priority);
            }

            if (category) {
                result = result.filter(ticket =>
                    ticket.category.toLowerCase() === category.toLowerCase()
                );
            }

            return send(res, 200, {
                total: result.length,
                tickets: result
            });
        }

        // GET - Ticket dashboard summary
        if (req.method === 'GET' && path === '/summary') {
            const countByStatus = {
                open: tickets.filter(ticket => ticket.status === 'open').length,
                inProgress: tickets.filter(ticket => ticket.status === 'in-progress').length,
                closed: tickets.filter(ticket => ticket.status === 'closed').length
            };

            const highPriority = tickets.filter(
                ticket => ticket.priority === 'high' && ticket.status !== 'closed'
            );

            return send(res, 200, {
                totalTickets: tickets.length,
                countByStatus,
                unresolvedHighPriority: highPriority
            });
        }

        // POST - Create ticket
        if (req.method === 'POST' && path === '/tickets') {
            const data = await getBody(req);

            if (!validTicket(data)) {
                return send(res, 400, { message: 'Invalid ticket data' });
            }

            const ticket = {
                id: nextId++,
                title: data.title.trim(),
                description: data.description.trim(),
                category: data.category.trim(),
                priority: data.priority,
                status: data.status,
                assignedTo: data.assignedTo.trim()
            };

            tickets.push(ticket);
            return send(res, 201, { message: 'Ticket created', ticket });
        }

        // GET / PUT / PATCH / DELETE one ticket
        const match = path.match(/^\/tickets\/(\d+)$/);

        if (match) {
            const id = Number(match[1]);
            const index = tickets.findIndex(ticket => ticket.id === id);
            const ticket = tickets[index];

            if (req.method === 'GET') {
                if (!ticket) {
                    return send(res, 404, { message: 'Ticket not found' });
                }

                return send(res, 200, ticket);
            }

            if (req.method === 'PUT') {
                if (!ticket) {
                    return send(res, 404, { message: 'Ticket not found' });
                }

                const data = await getBody(req);

                if (!validTicket(data)) {
                    return send(res, 400, { message: 'Invalid ticket data' });
                }

                tickets[index] = {
                    id,
                    title: data.title.trim(),
                    description: data.description.trim(),
                    category: data.category.trim(),
                    priority: data.priority,
                    status: data.status,
                    assignedTo: data.assignedTo.trim()
                };

                return send(res, 200, {
                    message: 'Ticket updated',
                    ticket: tickets[index]
                });
            }

            if (req.method === 'PATCH') {
                if (!ticket) {
                    return send(res, 404, { message: 'Ticket not found' });
                }

                const data = await getBody(req);
                const allowed = [
                    'title', 'description', 'category',
                    'priority', 'status', 'assignedTo'
                ];

                for (const key of Object.keys(data)) {
                    if (!allowed.includes(key)) {
                        return send(res, 400, { message: `Invalid field: ${key}` });
                    }
                }

                const updated = { ...ticket, ...data };

                if (!validTicket(updated)) {
                    return send(res, 400, { message: 'Invalid ticket data' });
                }

                Object.assign(ticket, data);

                return send(res, 200, {
                    message: 'Ticket partially updated',
                    ticket
                });
            }

            if (req.method === 'DELETE') {
                if (!ticket) {
                    return send(res, 404, { message: 'Ticket not found' });
                }

                tickets.splice(index, 1);
                return send(res, 200, { message: 'Ticket deleted' });
            }
        }

        return send(res, 404, { message: 'Route not found' });

    } catch (error) {
        console.error(error);
        return send(res, 400, { message: 'Invalid JSON or request data' });
    }
});

server.listen(3000, () => {
    console.log('Support Ticket API running at http://localhost:3000');
});
