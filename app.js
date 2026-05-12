//dom elements
const totalSubs = document.getElementById('total-subs')
const monthlyCost = document.getElementById('monthly-cost')
const annualCost = document.getElementById('annual-cost')
const avgCost = document.getElementById('avg-cost')
const upcomingList = document.getElementById('upcoming-list')


const searchInput = document.getElementById('search-input')
const addSubscriptionBtn = document.getElementById('add-subscription')
const subscriptionList = document.getElementById('subscription-list')


const modal = document.getElementById('subscription-modal')
const modalTitle = document.getElementById('modal-title')
const closeBtn = document.querySelector('.close')
const subscriptionForm = document.getElementById('subscription-form')
const subscriptionId = document.getElementById('subscription-id')
const serviceName = document.getElementById('service-name')
const category = document.getElementById('category')
const price = document.getElementById('price')
const billingCycle = document.getElementById('billing-cycle')
const nextPayment = document.getElementById('next-payment')


//set default next payment date to today
nextPayment.valueAsDate = new Date();

const cancelBtn = document.getElementById('cancel-btn')
const saveBtn = document.getElementById('save-btn')

//initialize the subscription array from localstorage
//subscription array is an array of objects
/*
[{id:,service:,category:,price:,billing cycle:,next payment:}]
*/
let subscriptions = JSON.parse(localStorage.getItem('subs')) || [];
function saveToLocalStorage() {
    localStorage.setItem('subs', JSON.stringify(subscriptions))
}

//display the subscription on page load
displaySubscriptions();
updateStats();
displayUpcomingPayments();

//close the modal
closeBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);

function closeModal() {
    modal.style.display = 'none';
    subscriptionForm.reset();//empty the content of the form
}

//close modal when clicking outside the modal
window.addEventListener('click', function (event) {
    if (event.target === modal) {
        closeModal();
    }
})

// open the modal
addSubscriptionBtn.addEventListener('click', openAddModal);
function openAddModal() {
    modalTitle.textContent = 'Add Subscription';
    subscriptionId.value = '';
    subscriptionForm.reset();
    nextPayment.valueAsDate = new Date();
    modal.style.display = 'block';
}

//utility functions
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    })

}
function capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}


function openEditModal(id) {
    const subscription = subscriptions.find(sub => sub.id === id)
    if (subscription) {
        modalTitle.textContent = 'Edit Subscription';
        subscriptionId.value = subscription.id;
        serviceName.value = subscription.service;
        category.value = subscription.category;
        price.value = subscription.price;
        billingCycle.value = subscription.billingCycle;
        nextPayment.value = subscription.nextPayment;
        modal.style.display = 'block';
    }
}

//submit  form
subscriptionForm.addEventListener('submit', saveSubscription);
function saveSubscription(e) {
    e.preventDefault();
    const id = subscriptionId.value || Date.now().toString();
    const newSubscription = {
        id: id,
        service: serviceName.value,
        category: category.value,
        price: parseFloat(price.value),
        billingCycle: billingCycle.value,
        nextPayment: nextPayment.value,

    }
    if (subscriptionId.value) {
        const index = subscriptions.findIndex(sub => sub.id === subscriptionId.value);
        subscriptions[index] = newSubscription;
    } else {
        subscriptions.push(newSubscription)
    }
    //save to storage
    saveToLocalStorage();

    displaySubscriptions();
    updateStats();
    displayUpcomingPayments();

    closeModal();

}

function displaySubscriptions(substoDisplay = subscriptions) {
    subscriptionList.innerHTML = '';
    if (substoDisplay.length === 0) {
        const row = document.createElement('tr')
        row.innerHTML = `<td colspan="6" style="text-align:center;">No Subscriptions found. Add one to get started!!</td>`;
        subscriptionList.appendChild(row)
        return;
    }
    substoDisplay.sort((a, b) => new Date(a.nextPayment) - new Date(b.nextPayment))//smallest to largest
    substoDisplay.forEach(sub => {
        const row = document.createElement('tr');
        //determine the payment status
        const today = new Date();
        const paymentDate = new Date(sub.nextPayment);
        let paymentStatus = '';
        if (paymentDate < today) {
            paymentStatus = 'past-due'
        } else if (paymentDate <= new Date(today.setDate(today.getDate() + 7))) {
            paymentStatus = 'upcoming-payment';
        }
        row.innerHTML = `
          <td>${capitalizeFirstLetter(sub.service)}</td> 
          <td><span class="category-tag ${sub.category}">${capitalizeFirstLetter(sub.category)}</span></td> 
          <td>${sub.price.toFixed(2)}</td> 
          <td>${capitalizeFirstLetter(sub.billingCycle)}</td> 
          <td class="${paymentStatus}">${formatDate(sub.nextPayment)}</td> 
          <td class="actions">
           <button class="btn-edit" data-id="${sub.id}">Edit</button>
           <button class="btn-delete delete" data-id="${sub.id}">Delete</button>
          </td> 

        `;
        subscriptionList.appendChild(row);
    });
    //add event listner to the buttons
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', function () {
            openEditModal(this.getAttribute('data-id'))
        })
    })

    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function () {
            deleteSubscription(this.getAttribute('data-id'))
        })
    })
}

function deleteSubscription(id) {
    if (confirm('Are you sure you want to delete this subcription')) {
        subscriptions = subscriptions.filter(sub => sub.id !== id)
        saveToLocalStorage();
        displaySubscriptions();
        updateStats();
        displayUpcomingPayments();
    }
}

function updateStats() {

    totalSubs.textContent = subscriptions.length;

    let monthly = 0;
    let annual = 0;
    subscriptions.forEach(sub => {
        switch (sub.billingCycle) {
            case 'monthly':
                monthly = monthly + sub.price;
                annual = annual + sub.price * 12;
                break;

            case 'quarterly':
                monthly = monthly + sub.price / 3;
                annual = annual + sub.price * 4;
                break;

            case 'biannually':
                monthly = monthly + sub.price / 6;
                annual = annual + sub.price * 2;
                break;

            case 'annually':
                monthly = monthly + sub.price / 12;
                annual = annual + sub.price;
                break;

        }
    });
    monthlyCost.textContent = `$${monthly.toFixed(2)}`;
    annualCost.textContent = `$${annual.toFixed(2)}`;
    avgCost.textContent = subscriptions.length ? `$${(monthly / subscriptions.length).toFixed(2)}` : '$0';


}

function displayUpcomingPayments() {
    if (subscriptions.length === 0) {
        upcomingList.innerHTML = '<p> no upcoming payments </p>'
        return;
    }

    const today = new Date();
    const thirtyDaysLater = new Date(today)
    thirtyDaysLater.setDate(today.getDate() + 30)

    //show only payments
    const upcoming = subscriptions.filter(sub => {
        const paymentDate = new Date(sub.nextPayment);
        return paymentDate >= today && paymentDate <= thirtyDaysLater;

    }).sort((a, b) => new Date(a.nextPayment) - new Date(b.nextPayment))

    if (upcoming.length === 0) {
        upcomingList.innerHTML = '<p> no upcoming payments in the next 30 days </p>'
        return;
    }

    upcomingList.innerHTML = '';
    upcoming.forEach(sub => {
        const item = document.createElement('div');
        item.className = 'upcoming-item'
        item.innerHTML = `
          <p>${sub.service} - <span class="date"> ${formatDate(sub.nextPayment)}</span> - $${sub.price.toFixed(2)}</p>
        `
        upcomingList.appendChild(item)
    })
}

//search
searchInput.addEventListener('input', searchSubscriptions);
function searchSubscriptions() {
    const searchTerm = searchInput.value.toLowerCase()
    if (searchTerm === '') {
        displaySubscriptions();
        return
    }
    const filteredSubs = subscriptions.filter(sub =>
        sub.service.toLowerCase().includes(searchTerm) ||
        sub.category.toLowerCase().includes(searchTerm) ||
        sub.billingCycle.toLowerCase().includes(searchTerm)
    )
    displaySubscriptions(filteredSubs);
}


